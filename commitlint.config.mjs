/** @type {import('@commitlint/types').UserConfig} */
const config = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    'commitlint-plugin-cspell',
    {
      rules: {
        /** Checks the commit header length excluding type and scope */
        'custom-header-max-length': ({ header }, when, value = 72) => {
          if (when === 'never') return [true];

          const withoutTypeScope = header.replace(/^\w+(\([^)]+\))?!?:\s*/, '');
          const valid = withoutTypeScope.length <= value;

          if (valid) return [true];

          return [
            false,
            `header length excluding type/scope must be <= ${value} characters (currently ${withoutTypeScope.length})`,
          ];
        },
      },
    },
  ],
  rules: {
    'cspell/body': [2, 'always'],
    'cspell/footer': [2, 'always'],
    'cspell/header': [2, 'always'],
    'cspell/scope': [2, 'always'],
    'cspell/subject': [2, 'always'],
    'cspell/type': [2, 'always'],
    'custom-header-max-length': [2, 'always', 72],
    'header-max-length': [0, 'always', 80],
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-case': [2, 'never', ['pascal-case', 'upper-case']],
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'chore',
        'ci',
        'build',
        'revert',
      ],
    ],
  },
};

export default config;
