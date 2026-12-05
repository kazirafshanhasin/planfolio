export default {
  required: [
    { label: 'Tasks', pattern: /^## Task \d+/m },
    { label: 'Expected responses', pattern: /expected response/i },
    { label: 'Misconceptions', pattern: /misconception/i },
    { label: 'Next steps', pattern: /next step/i },
  ],
  format: ['One "## Task N: type (level)" per task with "**Purpose.**", "**Prompt.**", "**Expected response.**", "**Likely misconception.**", "**Feedback.**" and "**Next step.**". End with "## Student version" listing only the prompts.'],
};
