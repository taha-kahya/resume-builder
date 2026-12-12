export interface User {
  id: string;
  /** Always lowercase. */
  email: string;
  passwordHash: string;
}

export interface NewUser {
  email: string;
  passwordHash: string;
}
