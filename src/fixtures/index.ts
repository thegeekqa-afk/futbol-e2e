import { test as base, expect } from '@playwright/test';
import { env } from '@config/env';
import { TeamsApi } from '@api/TeamsApi';
import { CommentsApi } from '@api/CommentsApi';
import { HomePage } from '@pages/HomePage';
import { TeamDetailPage } from '@pages/TeamDetailPage';
import { ApiMocker } from '@mocks/ApiMocker';
import { Team } from '@schemas/team.schema';

type Fixtures = {
  teamsApi: TeamsApi;
  commentsApi: CommentsApi;
  mock: ApiMocker;
  homePage: HomePage;
  detailPage: TeamDetailPage;
  /** Snapshot de /api/teams tomado al inicio del test: oráculo para comparar la UI. */
  apiTeams: Team[];
  /** Auto-fixture: omite los tests @write si ALLOW_WRITE no está activo. */
  writeGuard: void;
};

export const test = base.extend<Fixtures>({
  writeGuard: [
    async ({}, use, testInfo) => {
      testInfo.skip(testInfo.tags.includes('@write') && !env.allowWrite, 'Escribe en producción: ejecutar con ALLOW_WRITE=true');
      await use();
    },
    { auto: true },
  ],

  teamsApi: async ({ request }, use) => use(new TeamsApi(request)),
  commentsApi: async ({ request }, use) => use(new CommentsApi(request)),
  mock: async ({ page }, use) => use(new ApiMocker(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  detailPage: async ({ page }, use) => use(new TeamDetailPage(page)),
  apiTeams: async ({ teamsApi }, use) => use(await teamsApi.all()),
});

export { expect };
