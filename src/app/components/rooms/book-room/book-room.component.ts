import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { RoomFrameComponent } from '../room-frame/room-frame.component';
import { pickOne, roomLoad } from '../room-frame/room-load';
import subjects from '../../../../../shared/book-subjects.json';

/** The parts of an Open Library work the room uses. */
interface OpenLibraryWork {
  key: string;
  title: string;
  authors?: { name: string }[];
  cover_id?: number | null;
  first_publish_year?: number | null;
}

export interface Recommendation {
  title: string;
  author: string;
  year?: number | null;
  cover?: string;
  about: string;
  link: string;
}

/** Open Library's lists are fetched fifty at a time; see server/apis.js. */
const PAGES = 5;

/**
 * A bookshop: one book recommended from a random subject, from Open Library.
 */
@Component({
  selector: 'app-book-room',
  imports: [RoomFrameComponent],
  templateUrl: './book-room.component.html',
  styleUrls: ['./book-room.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookRoomComponent {
  private readonly http = inject(HttpClient);

  readonly pick = roomLoad(() => this.book());

  private book(): Observable<Recommendation> {
    const subject = pickOne(subjects);
    const offset = 50 * Math.floor(Math.random() * PAGES);

    return this.http
      .get<{ works: OpenLibraryWork[] }>(`/api/books/${subject.slug}`, { params: { offset } })
      .pipe(
        map((response): Recommendation => {
          // A book with a cover, when there is one: you judge it by its cover.
          const works = response?.works?.filter((w) => w.title) ?? [];
          const work = pickOne(works.some((w) => w.cover_id) ? works.filter((w) => w.cover_id) : works);
          return {
            title: work.title,
            author: work.authors?.map((a) => a.name).join(', ') || 'Unknown author',
            year: work.first_publish_year,
            cover: work.cover_id ? `https://covers.openlibrary.org/b/id/${work.cover_id}-M.jpg` : undefined,
            about: subject.label,
            // Only ever a work's page on Open Library, whatever the key says.
            link: /^\/works\/OL\d+W$/.test(work.key ?? '')
              ? `https://openlibrary.org${work.key}`
              : `https://openlibrary.org/subjects/${subject.slug}`,
          };
        })
      );
  }
}
