import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import golden from '../../../../shared/scoring-golden.json';
import { ApiService } from './api.service';
import { BeatmapDetail, LeaderboardEntry, ObjectResult, RecentScore } from './models';
import { standaloneApi } from './standalone-api';

const detail = {
  beatmap: {
    id: 3,
    title: 'Golden',
    difficultyName: 'Hard',
    overallDifficulty: golden.overallDifficulty,
    hpDrain: golden.hpDrain,
  },
  hitObjects: golden.hitObjects,
} as unknown as BeatmapDetail;
const finished = golden.cases.filter((c) => !c.expected.failed);
const best = finished.reduce((a, b) => (b.expected.totalScore > a.expected.totalScore ? b : a));
const worst = finished.reduce((a, b) => (b.expected.totalScore < a.expected.totalScore ? b : a));

describe('the API without a server', () => {
  let http: HttpClient;
  let files: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([standaloneApi])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    files = TestBed.inject(HttpTestingController);
  });

  async function play(playerName: string, results: unknown) {
    const api = TestBed.inject(ApiService);
    const { playId } = await firstValueFrom(api.startPlay(3));
    const response = firstValueFrom(
      api.submitScore(playId, { playerName, results: results as ObjectResult[] }),
    );
    files.expectOne('static-api/beatmaps/3.json').flush(detail);
    return response;
  }

  const leaderboard = (id: number) =>
    firstValueFrom(http.get<LeaderboardEntry[]>(`/api/beatmaps/${id}/leaderboard?limit=20`));

  it('serves the maps from static files', () => {
    http.get('/api/beatmaps').subscribe();
    http.get('/api/beatmaps/3').subscribe();
    files.expectOne('static-api/beatmaps.json');
    files.expectOne('static-api/beatmaps/3.json');
  });

  it('scores a play by the shared rules', async () => {
    const response = await play('Ann', best.results);
    expect(response.totalScore).toBe(best.expected.totalScore);
    expect(response.grade).toBe(best.expected.grade);
    expect(response).toMatchObject({ rank: 1, personalBest: true });
  });

  it("keeps each player's best score per map, whatever the case of the name", async () => {
    await play('Ann', worst.results);
    await play('Bob', best.results);
    expect(await play('ann', worst.results)).toMatchObject({ rank: 2, personalBest: false });
    expect((await leaderboard(3)).map((e) => [e.rank, e.playerName])).toEqual([
      [1, 'Bob'],
      [2, 'Ann'],
    ]);
    expect(await leaderboard(4)).toEqual([]);
  });

  it('lists recent plays, newest first', async () => {
    await play('Ann', worst.results);
    await play('Bob', best.results);
    const recent = await firstValueFrom(http.get<RecentScore[]>('/api/scores/recent?limit=8'));
    expect(recent.map((s) => s.playerName)).toEqual(['Bob', 'Ann']);
    expect(recent[0]).toMatchObject({ beatmapTitle: 'Golden', difficultyName: 'Hard' });
  });

  it('survives damaged storage', async () => {
    localStorage.setItem('tapwave.scores', '{oops');
    expect(await leaderboard(3)).toEqual([]);
  });
});
