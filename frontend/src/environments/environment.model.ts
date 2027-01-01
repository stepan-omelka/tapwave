import { HttpInterceptorFn } from '@angular/common/http';

export interface Environment {
  /** True in the build that plays without the server and keeps scores in the browser. */
  standalone: boolean;
  interceptors: HttpInterceptorFn[];
  /** Where songs are tried first, in front of their path; the game's own copy is the fallback. */
  songCdn: string | null;
}
