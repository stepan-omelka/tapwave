import { standaloneApi } from '../app/core/standalone-api';
import { Environment } from './environment.model';

export const environment: Environment = {
  standalone: true,
  interceptors: [standaloneApi],
  // Songs are nearly all of the traffic, and the host's bandwidth is shared with another app.
  songCdn: 'https://cdn.jsdelivr.net/gh/stepan-omelka/tapwave@main/frontend/public',
};
