import { BookRoomComponent } from './book-room.component';
import { openRoom } from '../room-frame/room-testing';
import subjects from '../../../../../shared/book-subjects.json';

const work = {
  key: '/works/OL1W',
  title: 'The Hobbit',
  authors: [{ name: 'J. R. R. Tolkien' }],
  cover_id: 123,
  first_publish_year: 1937,
};

describe('BookRoomComponent', () => {
  it('recommends a book on one of the subjects, with its cover and a link', async () => {
    const room = await openRoom(BookRoomComponent);
    const request = room.server.expectOne((req) => req.url.startsWith('/api/books/'));
    expect(subjects.map((s) => s.slug)).toContain(request.request.url.split('/').pop()!);

    request.flush({ works: [work] });

    expect(room.text()).toContain('Staff pick');
    expect(room.text()).toContain('The Hobbit');
    expect(room.text()).toContain('J. R. R. Tolkien, 1937');
    expect(room.fixture.nativeElement.querySelector('img').src).toContain('/b/id/123-M.jpg');
  });

  it('is bricked up when no book can be found', async () => {
    const room = await openRoom(BookRoomComponent);
    room.server
      .expectOne((req) => req.url.startsWith('/api/books/'))
      .flush({}, { status: 502, statusText: 'Bad Gateway' });

    expect(room.bricked()).toBe(true);
  });
});
