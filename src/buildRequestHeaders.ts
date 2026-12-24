/**
 * Removes keys from each member of a union type.
 *
 * The `Omit` of TypeScript merges the members of a union into one object type,
 * and the result does not require a `token` or a `projectId`. Use this type to
 * make the options of a function that wraps a function of this package.
 */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * The options that say which project a request reads, and the options that
 * the server accepts only with a token.
 *
 * A request needs a `token`. The only exception is a request that reads a
 * public project: it can give a `projectId` and no `token`, and then it
 * cannot have `includeDrafts` or `contentLink`.
 */
export type TokenOrProjectIdOptions =
  | {
      /**
       * DatoCMS API token to use
       *
       * Read more: https://www.datocms.com/docs/content-delivery-api/authentication
       */
      token: string;
      /**
       * The ID of the DatoCMS project, sent in the `X-Site-Id` header.
       *
       * A request with a `token` does not need it.
       */
      projectId?: string;
      /**
       * If true, return draft version of records instead of published ones
       *
       * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#preview-mode-to-retrieve-draft-content
       */
      includeDrafts?: boolean;
      /**
       * If true, embed metadata that enable Content Link
       *
       * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#content-link
       */
      contentLink?: 'v1' | 'vercel-v1';
    }
  | {
      /**
       * DatoCMS API token to use. A request with a `projectId` does not need
       * it.
       *
       * Read more: https://www.datocms.com/docs/content-delivery-api/authentication
       */
      token?: string;
      /**
       * The ID of a public DatoCMS project, sent in the `X-Site-Id` header.
       *
       * Use it to read a public project without a `token`: the request reads
       * only the published content of that project.
       */
      projectId: string;
      /**
       * The server refuses draft records when the request has no token. To
       * set this option to true, give a `token` that is always a string.
       */
      includeDrafts?: false;
      /**
       * The server refuses Content Link when the request has no token. To set
       * this option, give a `token` that is always a string.
       */
      contentLink?: undefined;
    };

export type BuildRequestHeadersOptions = TokenOrProjectIdOptions & {
  /**
   * If true, filter out invalid records, and narrow down GraphQL types where possible
   *
   * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#strict-mode-for-non-nullable-graphql-types
   */
  excludeInvalid?: boolean;
  /**
   * The name of the DatoCMS environment where to perform the query (defaults to primary environment)
   *
   * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#specifying-an-environment
   */
  environment?: string;
  /**
   * The base URL of your DatoCMS project (ie. `https://<YOUR-PROJECT-NAME>.admin.datocms.com`)
   *
   * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#content-link
   */
  baseEditingUrl?: string;
  /**
   * If true, receive the Cache Tags associated with the query
   *
   * Read more: https://www.datocms.com/docs/content-delivery-api/api-endpoints#cache-tags
   */
  returnCacheTags?: boolean;
  /**
   * Specify a custom Referer header. It can be useful to track down specific requests under
   * the Project Usages section (https://www.datocms.com/docs/general-concepts/project-account-usages)
   */
  referer?: string;
};

/**
 * Builds request headers for a GraphQL query towards DatoCMS Content Delivery
 * API.
 *
 * @return {HeadersInit} The built request headers
 */
export function buildRequestHeaders(
  /** The options to build the request headers from */
  options: BuildRequestHeadersOptions,
): HeadersInit {
  if (!options.token && !options.projectId) {
    throw new Error(
      'The `token` option is required. The only exception is a public project: give its ID in the `projectId` option to read its published content without a token.',
    );
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  };

  if (options.token) {
    // API token for the project
    headers.Authorization = `Bearer ${options.token}`;
  }

  if (options.projectId) {
    headers['X-Site-Id'] = options.projectId;
  }

  if (options.includeDrafts) {
    headers['X-Include-Drafts'] = 'true';
  }

  if (options.excludeInvalid) {
    headers['X-Exclude-Invalid'] = 'true';
  }

  if (options.environment) {
    headers['X-Environment'] = options.environment;
  }

  if (options.returnCacheTags) {
    headers['X-Cache-Tags'] = 'true';
  }

  if (options.contentLink) {
    headers['X-Visual-Editing'] = options.contentLink;
  }

  if (options.baseEditingUrl) {
    headers['X-Base-Editing-Url'] = options.baseEditingUrl;
  }

  if (options.referer) {
    headers.Referer = options.referer;
  }

  return headers;
}
