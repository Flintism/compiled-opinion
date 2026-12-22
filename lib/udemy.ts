import udemy from '../data/udemy-courses.json' with { type: 'json' };

export type UdemyCourse = { id: string; url: string; title: string; short: string; instructor: string; hours: number; rating: number; ratings: number; updated: string; checkedAt: string };

/** The listed course with this id, or undefined: UdemyPick renders nothing for an unlisted course. */
export const listedCourse = (id: string) => (udemy as { courses: UdemyCourse[] }).courses.find((c) => c.id === id);
