/** @type {import('@commitlint/types').UserConfig} */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Subjects in this repo start with a capital letter ("ci: Add ..."), allow any case
    'subject-case': [0]
  },
  // Dependabot bodies contain long release-note lines that break body-max-line-length
  ignores: [(message) => message.includes('Signed-off-by: dependabot[bot]')]
}
