import { describe, expect, it } from "vitest";
import {
  getCertificateConfigurationError,
  getConnectionConfigurationError,
} from "./check-supabase-connection.mjs";

const secureConnectionString =
  "postgresql://postgres:example-password@db.example-project.supabase.co:5432/postgres?sslmode=require";

describe("Supabase connection configuration", () => {
  it("requires a database URL", () => {
    expect(getConnectionConfigurationError("")).toBe("SUPABASE_DB_URL is required.");
  });

  it("rejects malformed or non-PostgreSQL URLs", () => {
    expect(getConnectionConfigurationError("not a url")).toMatch(/valid PostgreSQL URL/);
    expect(getConnectionConfigurationError("https://example.supabase.co")).toMatch(
      /PostgreSQL protocol/,
    );
  });

  it("rejects non-Supabase hosts and URLs that explicitly disable TLS", () => {
    expect(
      getConnectionConfigurationError(
        "postgresql://postgres:example-password@localhost:5432/postgres?sslmode=require",
      ),
    ).toMatch(/Supabase database hostname/);
    expect(
      getConnectionConfigurationError(
        "postgresql://postgres:example-password@db.example-project.supabase.co:5432/postgres?sslmode=disable",
      ),
    ).toMatch(/enable TLS/);
  });

  it("accepts a TLS-protected Supabase database URL", () => {
    expect(getConnectionConfigurationError(secureConnectionString)).toBeNull();
    expect(
      getConnectionConfigurationError(
        "postgresql://postgres:example-password@db.example-project.supabase.co:5432/postgres",
      ),
    ).toBeNull();
  });

  it("accepts PEM certificate content and rejects invalid certificate content", () => {
    expect(getCertificateConfigurationError("not a certificate")).toMatch(/PEM certificate file/);
    expect(
      getCertificateConfigurationError(
        "-----BEGIN CERTIFICATE-----\ncertificate\n-----END CERTIFICATE-----",
      ),
    ).toBeNull();
  });
});
