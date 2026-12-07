import { http, HttpResponse, type JsonBodyType } from 'msw';
import type { ProblemDetails } from '@repzin/api';
import { buildProblem } from './builders';

function toUrlPattern(path: string): string {
  return path.startsWith('/') ? `*${path}` : path;
}

export function mockGet<T extends JsonBodyType>(path: string, body: T, status = 200) {
  return http.get(toUrlPattern(path), () => HttpResponse.json(body, { status }));
}

export function mockProblem(
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  status: number,
  code: string,
  extra?: Partial<ProblemDetails>,
) {
  return http[method](toUrlPattern(path), () =>
    HttpResponse.json(buildProblem(code, status, extra), {
      status,
      headers: { 'content-type': 'application/problem+json' },
    }),
  );
}
