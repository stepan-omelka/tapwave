import { HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { filter, map, of } from 'rxjs';
import { calculateScore } from '../game/score-keeper';
import {
  BeatmapDetail,
  LeaderboardEntry,
  RecentScore,
  SubmitScoreRequest,
  SubmitScoreResponse,
} from './models';

const STORAGE_KEY = 'tapwave.scores';

type StoredScore = Omit<LeaderboardEntry, 'rank'> & RecentScore;

/** Answers the server's API in the browser: maps from static files, scores from localStorage. */
export const standaloneApi: HttpInterceptorFn = (request, next) => {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  const limit = Number(searchParams.get('limit')) || 20;
  const [, resource, id, action] = pathname.split('/').slice(1);

  if (resource === 'beatmaps' && action === 'plays') {
    return ok({ playId: id, startedAt: new Date().toISOString() });
  }
  if (resource === 'beatmaps' && action === 'leaderboard') {
    return ok(leaderboard(readScores(), Number(id)).slice(0, limit));
  }
  if (resource === 'scores') {
    return ok(readScores().reverse().slice(0, limit));
  }
  if (resource === 'plays') {
    return next(new HttpRequest<unknown>('GET', mapFile(id))).pipe(
      filter((event) => event instanceof HttpResponse),
      map((event) => {
        const detail = event.body as BeatmapDetail;
        return new HttpResponse({ body: saveScore(detail, request.body as SubmitScoreRequest) });
      }),
    );
  }
  return next(request.clone({ url: mapFile(id) }));
};

function mapFile(id?: string): string {
  return id ? `static-api/beatmaps/${id}.json` : 'static-api/beatmaps.json';
}

function ok(body: unknown) {
  return of(new HttpResponse({ body }));
}

function saveScore(detail: BeatmapDetail, request: SubmitScoreRequest): SubmitScoreResponse {
  const { beatmap, hitObjects } = detail;
  const { failed, ...summary } = calculateScore(
    hitObjects,
    request.results,
    beatmap.overallDifficulty,
    beatmap.hpDrain,
  );
  const scores = readScores();
  const score: StoredScore = {
    ...summary,
    scoreId: (scores.at(-1)?.scoreId ?? 0) + 1,
    playerName: request.playerName,
    beatmapId: beatmap.id,
    beatmapTitle: beatmap.title,
    difficultyName: beatmap.difficultyName,
    createdAt: new Date().toISOString(),
  };
  scores.push(score);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Storage can be unavailable (private mode); the results screen still shows the play.
  }
  const best = leaderboard(scores, beatmap.id).find((entry) => isSamePlayer(entry, score))!;
  return {
    ...summary,
    scoreId: score.scoreId,
    rank: best.rank,
    personalBest: best.scoreId === score.scoreId,
  };
}

/** Each player's best score on the map; ties go to whoever set it first, as in LeaderboardQueries.java. */
function leaderboard(scores: StoredScore[], beatmapId: number): LeaderboardEntry[] {
  return scores
    .filter((score) => score.beatmapId === beatmapId)
    .sort((a, b) => b.totalScore - a.totalScore || a.scoreId - b.scoreId)
    .filter((score, i, sorted) => sorted.findIndex((other) => isSamePlayer(other, score)) === i)
    .map((score, i) => ({ ...score, rank: i + 1 }));
}

function isSamePlayer(a: { playerName: string }, b: { playerName: string }): boolean {
  return a.playerName.toLowerCase() === b.playerName.toLowerCase();
}

function readScores(): StoredScore[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
