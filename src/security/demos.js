import { OwaspDemo, SqlInjectionDemo, XssDemo, CsrfDemo, CorsDemo, SsrfDemo, TlsDemo } from './demosA.jsx';
import { CryptoToolsDemo, PasswordHashDemo, SessionDemo, JwtDemo, OAuthDemo, SecretsDemo, IamDemo } from './demosB.jsx';
import { CspDemo, DdosDemo, ValidationDemo, DepScanDemo, PenTestDemo, PromptInjectionDemo } from './demosC.jsx';

export const SEC_DEMOS = {
  'owasp-top-10': OwaspDemo,
  'sql-injection': SqlInjectionDemo,
  xss: XssDemo,
  csrf: CsrfDemo,
  cors: CorsDemo,
  ssrf: SsrfDemo,
  'https-tls': TlsDemo,
  'hashing-encryption': CryptoToolsDemo,
  'password-hashing': PasswordHashDemo,
  'secure-sessions': SessionDemo,
  'jwt-security': JwtDemo,
  'oauth-security': OAuthDemo,
  'secrets-management': SecretsDemo,
  'iam-least-privilege': IamDemo,
  'security-headers-csp': CspDemo,
  'rate-limiting-ddos': DdosDemo,
  'input-validation': ValidationDemo,
  'dependency-scanning': DepScanDemo,
  'penetration-testing': PenTestDemo,
  'prompt-injection': PromptInjectionDemo,
};
