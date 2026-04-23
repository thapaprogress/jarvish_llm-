const { searchWeb } = require('./webSearchService');

async function executeTool(name, args, context) {
  switch (name) {
    case 'search_interview_questions': {
      const query = args.company
        ? `${args.role} interview questions at ${args.company}`
        : `${args.role} interview questions`;
      const results = await searchWeb(query);
      context.addToolResult(name, { query, results });
      return { questions: results.slice(0, 5), source: 'web_search' };
    }

    case 'save_note': {
      context.addToolResult(name, args);
      const note = `[${args.category.toUpperCase()}] ${args.content}`;
      if (context.notes) {
        context.setNotes(context.notes + '\n' + note);
      } else {
        context.setNotes(note);
      }
      return { saved: true, category: args.category, content: args.content };
    }

    case 'analyze_response': {
      const text = args.response_text;
      const wordCount = text.split(/\s+/).length;
      const hasSpecifics = /\d+%|\$|specific|exactly|implemented|built|led|managed|created/i.test(text);
      const hasStructure = /first|second|additionally|furthermore|for example|such as/i.test(text);
      const clarity = Math.min(10, Math.round((hasStructure ? 6 : 3) + (wordCount > 20 ? 2 : 0) + (wordCount > 50 ? 2 : 0)));
      const depth = Math.min(10, Math.round((hasSpecifics ? 7 : 3) + (wordCount > 30 ? 2 : 0) + (wordCount > 60 ? 1 : 0)));
      const relevance = Math.min(10, Math.round(6 + (wordCount > 15 ? 2 : 0) + (hasSpecifics ? 2 : 0)));
      const overall = Math.round((clarity + depth + relevance) / 3 * 10) / 10;

      const result = { clarity, depth, relevance, overall, wordCount };
      context.addToolResult(name, result);
      return result;
    }

    case 'suggest_improvement': {
      const improved = generateImprovedAnswer(args.original_answer, args.context);
      context.addToolResult(name, { original: args.original_answer, improved });
      return { original: args.original_answer, improved, context: args.context };
    }

    case 'generate_followup': {
      const topic = args.topic;
      const depth = args.depth || 'moderate';
      const followups = generateFollowups(topic, depth);
      context.addToolResult(name, { topic, followups });
      return { topic, followups };
    }

    case 'web_search': {
      const results = await searchWeb(args.query);
      context.addToolResult(name, { query: args.query, results });
      return { query: args.query, results: results.slice(0, 5) };
    }

    case 'summarize_session': {
      const history = context.history;
      const userMessages = history.filter(h => h.role === 'user');
      const assistantMessages = history.filter(h => h.role === 'assistant');
      const summary = {
        totalExchanges: userMessages.length,
        topicsDiscussed: extractTopics(userMessages),
        duration: history.length > 1
          ? Math.round((history[history.length - 1].timestamp - history[0].timestamp) / 60000)
          : 0,
        keyPoints: assistantMessages.slice(-3).map(m => m.content.slice(0, 100)),
      };
      context.addToolResult(name, summary);
      return summary;
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function generateImprovedAnswer(original, questionContext) {
  const tips = [];
  if (!/\d+%|\$|\d+ (people|team|project|month|year)/i.test(original)) {
    tips.push('Add specific metrics or numbers (e.g., "improved performance by 40%", "managed a team of 5")');
  }
  if (!/first|then|finally|as a result/i.test(original)) {
    tips.push('Structure your answer using STAR method (Situation, Task, Action, Result)');
  }
  if (original.split(/\s+/).length < 30) {
    tips.push('Expand your answer with more detail and context');
  }
  if (!/I led|I built|I created|I implemented|I managed/i.test(original)) {
    tips.push('Use "I" statements to emphasize your personal contributions');
  }

  return tips.length > 0
    ? `Suggestions to improve:\n${tips.map((t, i) => `${i + 1}. ${t}`).join('\n')}`
    : 'Your answer is already strong! Consider adding even more specific examples.';
}

function generateFollowups(topic, depth) {
  const templates = {
    surface: [
      `Can you tell me more about your experience with ${topic}?`,
      `What interests you most about ${topic}?`,
    ],
    moderate: [
      `Describe a challenging situation you faced with ${topic} and how you resolved it.`,
      `How do you stay current with best practices in ${topic}?`,
      `What trade-offs have you made when working with ${topic}?`,
    ],
    deep: [
      `Walk me through the architecture of a ${topic} system you designed. What would you change?`,
      `How would you handle scaling ${topic} for 10x traffic? What breaks first?`,
      `Compare and contrast different approaches to ${topic}. When would you choose each?`,
    ],
  };
  return templates[depth] || templates.moderate;
}

function extractTopics(messages) {
  const words = messages
    .map(m => m.content)
    .join(' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 5);
  const freq = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

module.exports = { executeTool };
