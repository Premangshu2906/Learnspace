export type Video = { id: string; title: string; position: number; thumbnail?: string; duration?: string };
export type Course = {
  id: string; title: string; description: string; playlistId: string; playlistUrl: string;
  videos: Video[]; completed: string[]; color: string; createdAt: string;
};
export type Activity = Record<string, string[]>;
export type AppData = { courses: Course[]; activity: Activity; theme: 'light'|'dark' };
