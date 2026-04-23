const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'search_interview_questions',
      description: 'Search the web for common interview questions for a given role or company. Use when the user wants to know what questions they might face.',
      parameters: {
        type: 'object',
        properties: {
          role: { type: 'string', description: 'Job role or title (e.g. "Frontend Engineer")' },
          company: { type: 'string', description: 'Company name (optional, empty string if not specified)' },
        },
        required: ['role', 'company'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_note',
      description: 'Save an important note about the interview for later review. Use when the user asks to note something or when a key insight should be saved.',
      parameters: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Note category: tips, questions, feedback, or general' },
          content: { type: 'string', description: 'The note content to save' },
        },
        required: ['category', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_response',
      description: 'Analyze the quality of the user response to an interview question. Rates on clarity, depth, and relevance (1-10 each). Use after the user answers a question.',
      parameters: {
        type: 'object',
        properties: {
          response_text: { type: 'string', description: 'The user response to analyze' },
        },
        required: ['response_text'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'suggest_improvement',
      description: 'Generate an improved version of the user answer. Use when the user asks how to improve their response.',
      parameters: {
        type: 'object',
        properties: {
          original_answer: { type: 'string', description: 'The original answer to improve' },
          context: { type: 'string', description: 'The interview question being answered' },
        },
        required: ['original_answer', 'context'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_followup',
      description: 'Generate likely follow-up questions the interviewer might ask next. Use when the user wants to prepare for the next question.',
      parameters: {
        type: 'object',
        properties: {
          topic: { type: 'string', description: 'The topic of the current discussion' },
          depth: { type: 'string', description: 'Expected depth of follow-up: surface, moderate, or deep. Default is moderate.' },
        },
        required: ['topic', 'depth'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'web_search',
      description: 'Search the web for general information. Use when you need facts, definitions, or current information beyond your training data.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query string' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'summarize_session',
      description: 'Generate a summary of the current interview practice session. Use when the user asks for a recap or summary.',
      parameters: {
        type: 'object',
        properties: {
          focus: { type: 'string', description: 'What to focus the summary on, e.g. "strengths" or "improvements". Default is "all".' },
        },
        required: ['focus'],
      },
    },
  },
];

module.exports = { TOOL_SCHEMAS };
