async function searchWeb(query) {
  const results = [];

  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'JarvisAI/2.0' },
    });
    const data = await response.json();

    if (data.AbstractText) {
      results.push({ text: data.AbstractText, url: data.AbstractURL || '' });
    }

    if (data.RelatedTopics) {
      for (const topic of data.RelatedTopics.slice(0, 8)) {
        if (topic.Text) {
          results.push({ text: topic.Text, url: topic.FirstURL || '' });
        } else if (topic.Topics) {
          for (const sub of topic.Topics.slice(0, 2)) {
            if (sub.Text) {
              results.push({ text: sub.Text, url: sub.FirstURL || '' });
            }
          }
        }
      }
    }

    if (data.Results) {
      for (const r of data.Results.slice(0, 3)) {
        if (r.Text) {
          results.push({ text: r.Text, url: r.FirstURL || '' });
        }
      }
    }
  } catch (err) {
    console.error('[WebSearch] JSON API error:', err.message);
  }

  if (results.length < 3) {
    try {
      const htmlUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const htmlResponse = await fetch(htmlUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html',
        },
      });
      const html = await htmlResponse.text();

      const snippetRegex = /class="result__snippet"[^>]*>(.*?)<\/a>/gs;
      const titleRegex = /class="result__a"[^>]*>(.*?)<\/a>/gs;
      const linkRegex = /class="result__url"[^>]*>(.*?)<\/a>/gs;

      const snippets = [];
      const titles = [];
      let match;

      while ((match = snippetRegex.exec(html)) !== null && snippets.length < 5) {
        const text = match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
        if (text) snippets.push(text);
      }

      while ((match = titleRegex.exec(html)) !== null && titles.length < 5) {
        const text = match[1].replace(/<[^>]+>/g, '').trim();
        if (text) titles.push(text);
      }

      const count = Math.max(snippets.length, titles.length);
      for (let i = 0; i < count; i++) {
        const title = titles[i] || '';
        const snippet = snippets[i] || '';
        if (title || snippet) {
          results.push({
            text: title && snippet ? `${title}: ${snippet}` : title || snippet,
            url: '',
          });
        }
      }
    } catch (err) {
      console.error('[WebSearch] HTML fallback error:', err.message);
    }
  }

  if (results.length === 0) {
    results.push({
      text: `No web results found for "${query}". Using training data to answer.`,
      url: '',
    });
  }

  return results.slice(0, 8);
}

module.exports = { searchWeb };