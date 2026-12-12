export interface ApiIssue {
  path: string;
  message: string;
}

/** The API's error body (docs/architecture/backend.md#error-format). */
interface ErrorBody {
  error?: unknown;
  message?: unknown;
  issues?: unknown;
}

export interface ApiErrorDetails {
  status: number;
  /** Machine-readable code from the API, e.g. "EmailTaken"; "Network" if unreachable. */
  code: string;
  message: string;
  issues?: readonly ApiIssue[];
}

/** Any failed API call: an error response, or no response at all (status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: readonly ApiIssue[];

  constructor({ status, code, message, issues = [] }: ApiErrorDetails) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }

  static network(): ApiError {
    return new ApiError({
      status: 0,
      code: 'Network',
      message: "Can't reach the server. Check your connection.",
    });
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const body = await readBody(response);
    return new ApiError({
      status: response.status,
      code: typeof body.error === 'string' ? body.error : 'Unknown',
      message: typeof body.message === 'string' ? body.message : 'Something went wrong.',
      issues: Array.isArray(body.issues) ? (body.issues as ApiIssue[]) : [],
    });
  }

  /** The message for one field, e.g. issueFor('email'), for showing next to the input. */
  issueFor(path: string): string | undefined {
    return this.issues.find((issue) => issue.path === path)?.message;
  }
}

async function readBody(response: Response): Promise<ErrorBody> {
  try {
    return (await response.json()) as ErrorBody;
  } catch {
    return {};
  }
}
