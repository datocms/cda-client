import { describe, expect, it } from 'vitest';
import {
  type BuildRequestHeadersOptions,
  type DistributiveOmit,
  buildRequestHeaders,
} from '../buildRequestHeaders.js';
import { type ExecuteQueryOptions, executeQuery } from '../executeQuery.js';

// A fetch function that records the headers of each request and answers
// with an empty result.
function recordingFetch() {
  const requests: Record<string, string>[] = [];

  const fetchFn = async (_input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(init?.headers as Record<string, string>);

    return new Response(JSON.stringify({ data: {} }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  return { fetchFn, requests };
}

describe('buildRequestHeaders', () => {
  it('with only a token: sends the Authorization header and no X-Site-Id', () => {
    expect(buildRequestHeaders({ token: 'my-token' })).toStrictEqual({
      Accept: 'application/json',
      Authorization: 'Bearer my-token',
    });
  });

  it('with only a project ID: sends X-Site-Id and no Authorization header', () => {
    expect(buildRequestHeaders({ projectId: '12345' })).toStrictEqual({
      Accept: 'application/json',
      'X-Site-Id': '12345',
    });
  });

  it('with a token and a project ID: sends the two headers', () => {
    expect(
      buildRequestHeaders({ token: 'my-token', projectId: '12345' }),
    ).toStrictEqual({
      Accept: 'application/json',
      Authorization: 'Bearer my-token',
      'X-Site-Id': '12345',
    });
  });

  // The types refuse this call. The check at run time is for callers that
  // do not use the types.
  it('with no token and no project ID: throws an error', () => {
    expect(() =>
      buildRequestHeaders({} as BuildRequestHeadersOptions),
    ).toThrowError(/projectId/);
  });

  // The server refuses `includeDrafts` and `contentLink` without a token,
  // and the types refuse them. For callers that do not use the types, the
  // client sends them, and the server gives the error.
  it('with only a project ID: sends the other options to the server', () => {
    expect(
      buildRequestHeaders({
        projectId: '12345',
        includeDrafts: true,
        contentLink: 'v1',
        environment: 'sandbox',
      } as unknown as BuildRequestHeadersOptions),
    ).toStrictEqual({
      Accept: 'application/json',
      'X-Site-Id': '12345',
      'X-Include-Drafts': 'true',
      'X-Visual-Editing': 'v1',
      'X-Environment': 'sandbox',
    });
  });
});

describe('executeQuery', () => {
  it('with only a token: sends the Authorization header and no X-Site-Id', async () => {
    const { fetchFn, requests } = recordingFetch();

    await executeQuery('{ allArticles { id } }', {
      token: 'my-token',
      fetchFn,
    });

    expect(requests[0].Authorization).toBe('Bearer my-token');
    expect(requests[0]).not.toHaveProperty('X-Site-Id');
  });

  it('with only a project ID: sends X-Site-Id and no Authorization header', async () => {
    const { fetchFn, requests } = recordingFetch();

    await executeQuery('{ allArticles { id } }', {
      projectId: '12345',
      fetchFn,
    });

    expect(requests[0]['X-Site-Id']).toBe('12345');
    expect(requests[0]).not.toHaveProperty('Authorization');
  });

  it('with a token and a project ID: sends the two headers', async () => {
    const { fetchFn, requests } = recordingFetch();

    await executeQuery('{ allArticles { id } }', {
      token: 'my-token',
      projectId: '12345',
      fetchFn,
    });

    expect(requests[0].Authorization).toBe('Bearer my-token');
    expect(requests[0]['X-Site-Id']).toBe('12345');
  });

  it('with no token and no project ID: rejects, and sends no request', async () => {
    const { fetchFn, requests } = recordingFetch();

    await expect(
      executeQuery('{ allArticles { id } }', {
        fetchFn,
      } as ExecuteQueryOptions),
    ).rejects.toThrowError(/projectId/);

    expect(requests).toHaveLength(0);
  });
});

// The compiler checks these calls when it builds the package: a line below
// `@ts-expect-error` must have a type error. The functions are never called.
describe('the types of the options', () => {
  const maybeToken = undefined as string | undefined;
  const draftMode = false as boolean;

  function _acceptedCalls() {
    buildRequestHeaders({ token: 'my-token' });
    buildRequestHeaders({ projectId: '12345' });
    buildRequestHeaders({ token: 'my-token', projectId: '12345' });
    buildRequestHeaders({ token: maybeToken, projectId: '12345' });
    executeQuery('{ allArticles { id } }', { projectId: '12345' });
    buildRequestHeaders({ projectId: '12345', includeDrafts: false });
    buildRequestHeaders({
      token: 'my-token',
      projectId: '12345',
      includeDrafts: draftMode,
      contentLink: 'v1',
    });
  }

  // The server accepts these options only with a token.
  function _refusedCallsWithNoToken() {
    // @ts-expect-error draft records need a token
    buildRequestHeaders({ projectId: '12345', includeDrafts: true });
    // @ts-expect-error draft records need a token, and the option is possibly true
    buildRequestHeaders({ projectId: '12345', includeDrafts: draftMode });
    // @ts-expect-error Content Link needs a token
    buildRequestHeaders({ projectId: '12345', contentLink: 'v1' });
    // @ts-expect-error draft records need a token, and the token is possibly undefined
    buildRequestHeaders({
      token: maybeToken,
      projectId: '12345',
      includeDrafts: true,
    });
  }

  function _refusedCalls() {
    // @ts-expect-error no token and no project ID
    buildRequestHeaders({});
    // @ts-expect-error no token and no project ID
    buildRequestHeaders({ includeDrafts: true });
    // @ts-expect-error the token is possibly undefined, and there is no project ID
    buildRequestHeaders({ token: maybeToken });
    // @ts-expect-error no token and no project ID
    executeQuery('{ allArticles { id } }', { variables: {} });
  }

  // A function that wraps `executeQuery` and gives the token itself.
  function _wrapperThatGivesTheToken(
    options: Omit<ExecuteQueryOptions, 'token'>,
  ) {
    return executeQuery('{ allArticles { id } }', {
      ...options,
      token: 'my-token',
    });
  }

  // A function that wraps `executeQuery` and removes a different option.
  function _wrapperWithDistributiveOmit(
    options: DistributiveOmit<ExecuteQueryOptions, 'fetchFn'>,
  ) {
    return executeQuery('{ allArticles { id } }', options);
  }

  function _wrapperWithOmit(options: Omit<ExecuteQueryOptions, 'fetchFn'>) {
    // @ts-expect-error `Omit` merges the union, thus the token and the project ID are optional
    return executeQuery('{ allArticles { id } }', options);
  }

  it('compile', () => {
    expect(_acceptedCalls).toBeTypeOf('function');
    expect(_refusedCalls).toBeTypeOf('function');
    expect(_refusedCallsWithNoToken).toBeTypeOf('function');
    expect(_wrapperThatGivesTheToken).toBeTypeOf('function');
    expect(_wrapperWithDistributiveOmit).toBeTypeOf('function');
    expect(_wrapperWithOmit).toBeTypeOf('function');
  });
});
