import { downloadCsv } from "../../../finance/downloadCsv";

export interface NewCredential {
  name?: string;
  username: string;
  temporaryPassword: string;
}

/** Saves new sign-in details as a CSV file. */
export function downloadCredentials(filename: string, credentials: NewCredential[]) {
  downloadCsv(
    filename,
    ["Name", "Username", "Temporary password"],
    credentials.map((c) => [c.name, c.username, c.temporaryPassword]),
  );
}

/** Sign-in details of one new account. The server never shows them again. */
export default function NewCredentials({ username, temporaryPassword }: NewCredential) {
  return (
    <div className="notice success" role="status">
      Account created. Username: <strong>{username}</strong> · Temporary password:{" "}
      <strong className="code">{temporaryPassword}</strong>
      <br />
      Hand these over privately. The password is shown only once and must be changed at the
      first sign-in.
    </div>
  );
}
