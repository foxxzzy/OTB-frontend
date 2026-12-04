/** Unit tests must explicitly mock external providers; never use developer credentials. */
globalThis.fetch=(()=>{throw new Error('External network is disabled in app unit tests. Mock the provider explicitly.');}) as typeof fetch;
