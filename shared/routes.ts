import { z } from 'zod';
import { teams, seasons, standings } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  seasons: {
    list: {
      method: 'GET' as const,
      path: '/api/seasons',
      responses: {
        200: z.array(z.custom<typeof seasons.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/seasons/:id',
      responses: {
        200: z.custom<typeof seasons.$inferSelect & { standings: (typeof standings.$inferSelect & { team: typeof teams.$inferSelect })[] }>(),
        404: errorSchemas.notFound,
      },
    }
  },
  teams: {
    list: {
      method: 'GET' as const,
      path: '/api/teams',
      responses: {
        200: z.array(z.custom<typeof teams.$inferSelect>()),
      },
    }
  },
  trends: {
    get: {
      method: 'GET' as const,
      path: '/api/trends',
      input: z.object({
        teamIds: z.string().optional(), // Comma separated IDs
      }).optional(),
      responses: {
        200: z.array(z.object({
          teamName: z.string(),
          data: z.array(z.object({
            seasonName: z.string(),
            position: z.number(),
            points: z.number(),
            gf: z.number(),
            ga: z.number(),
          }))
        })),
      },
    }
  },
  // === PREDICTIONS ENGINE ===
  predictions: {
    teams: {
      method: 'GET' as const,
      path: '/api/predictions/teams',
    },
    fixture: {
      method: 'GET' as const,
      path: '/api/predictions/fixture',
      // Query params: homeTeam, awayTeam
    },
    nearCertainties: {
      method: 'GET' as const,
      path: '/api/predictions/near-certainties',
      // Query params: minConfidence (default 90)
    },
    accumulators: {
      method: 'GET' as const,
      path: '/api/predictions/accumulators',
      // Query params: minConfidence, minFolds, maxFolds
    },
    fixtureAccumulators: {
      method: 'POST' as const,
      path: '/api/predictions/fixture-accumulators',
      // Body: { fixtures: [{homeTeam, awayTeam}], minFolds, maxFolds }
    },
    teamProfile: {
      method: 'GET' as const,
      path: '/api/predictions/team-profile/:team',
    },
    backtest: {
      method: 'GET' as const,
      path: '/api/predictions/backtest',
    },
    syncData: {
      method: 'POST' as const,
      path: '/api/predictions/sync',
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
