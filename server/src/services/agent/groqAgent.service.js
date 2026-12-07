import { env } from '../../config/env.js';
import { getGroqClient } from '../../config/groq.js';
import { buildAnalystSystemPrompt } from './prompts.js';
import { AGENT_TOOLS, executeAgentTool } from './tools.js';
import { stripThinkTags } from '../rag/reportAnalyzer.service.js';

/**
 * Helper to stream text while stripping <think>...</think> blocks if emitted by reasoning models.
 */
function createThinkStripper(onVisibleText) {
  let buffer = '';
  let insideThink = false;

  return {
    push(chunk) {
      buffer += chunk;
      while (buffer.length > 0) {
        if (insideThink) {
          const endIdx = buffer.indexOf('</think>');
          if (endIdx === -1) {
            // Keep tail in case </think> spans chunks
            if (buffer.length > 16) buffer = buffer.slice(-16);
            break;
          }
          buffer = buffer.slice(endIdx + 8);
          insideThink = false;
        } else {
          const startIdx = buffer.indexOf('<think>');
          if (startIdx === -1) {
            // Hold last 7 chars in case '<think>' is split across chunks
            const safeLen = Math.max(0, buffer.length - 7);
            if (safeLen > 0) {
              onVisibleText(buffer.slice(0, safeLen));
              buffer = buffer.slice(safeLen);
            }
            break;
          }
          if (startIdx > 0) {
            onVisibleText(buffer.slice(0, startIdx));
          }
          buffer = buffer.slice(startIdx + 7);
          insideThink = true;
        }
      }
    },
    flush() {
      if (!insideThink && buffer.length > 0) {
        onVisibleText(buffer);
      }
      buffer = '';
    },
  };
}

async function createCompletionWithFallback(groq, payload) {
  try {
    return await groq.chat.completions.create({
      ...payload,
      model: env.groqPrimaryModel,
    });
  } catch (err) {
    if (env.groqFastModel && env.groqFastModel !== env.groqPrimaryModel) {
      console.warn(
        `[GroqAgent] Primary model (${env.groqPrimaryModel}) error (${err.message}); switching to ${env.groqFastModel}`
      );
      return await groq.chat.completions.create({
        ...payload,
        model: env.groqFastModel,
      });
    }
    throw err;
  }
}

export async function runFinancialAgent({
  user,
  history = [],
  userMessage,
  activeReports = [],
  activeTickers = [],
  onStatus = () => {},
  onToken = () => {},
}) {
  const groq = getGroqClient();

  const systemPrompt = buildAnalystSystemPrompt({
    experienceLevel: user?.experienceLevel || 'beginner',
    activeReports,
    activeTickers,
  });

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const defaultReportIds = activeReports.map((r) => String(r._id));
  const collectedCitations = [];
  const toolCallsUsed = [];

  // Tool-calling loop (non-streamed planning rounds, up to 4 hops)
  for (let round = 0; round < 4; round++) {
    onStatus(round === 0 ? 'Analyzing request & selecting data sources...' : 'Synthesizing financial data...');

    const response = await createCompletionWithFallback(groq, {
      messages,
      tools: AGENT_TOOLS,
      tool_choice: 'auto',
      temperature: 0.2,
      max_tokens: 2200,
    });

    const msg = response.choices?.[0]?.message;
    if (!msg) break;

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      messages.push({
        role: 'assistant',
        content: msg.content || '',
        tool_calls: msg.tool_calls,
      });

      for (const tc of msg.tool_calls) {
        const fnName = tc.function?.name;
        let parsedArgs = {};
        try {
          parsedArgs = tc.function?.arguments ? JSON.parse(tc.function.arguments) : {};
        } catch {
          parsedArgs = {};
        }

        toolCallsUsed.push(fnName);
        if (fnName === 'search_report_chunks') {
          onStatus('Searching uploaded report pages via RAG...');
        } else if (fnName === 'get_indian_stock_financials') {
          onStatus(`Fetching NSE/BSE data for ${parsedArgs.symbol || 'stock'}...`);
        } else if (fnName === 'compare_indian_companies') {
          onStatus('Fetching peer financials for comparison...');
        }

        const { result, citations } = await executeAgentTool({
          name: fnName,
          args: parsedArgs,
          userId: user._id,
          defaultReportIds,
        });

        collectedCitations.push(...citations);

        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          name: fnName,
          content: JSON.stringify(result),
        });
      }
      continue;
    }

    // No tool calls requested -> we have the final answer (or can stream final answer)
    const directText = stripThinkTags(msg.content || '');
    if (directText) {
      // Emit tokens cleanly for streaming UI consistency
      const words = directText.split(/(\s+)/);
      for (const chunk of words) {
        onToken(chunk);
      }
      return {
        answer: directText,
        citations: deduplicateCitations(collectedCitations),
        toolCalls: [...new Set(toolCallsUsed)],
      };
    }
    break;
  }

  // Final streamed synthesis pass after tool outputs are attached
  onStatus('Writing detailed financial explanation...');
  const stream = await createCompletionWithFallback(groq, {
    messages,
    temperature: 0.25,
    max_tokens: 2600,
    stream: true,
  });

  let fullRaw = '';
  let fullVisible = '';
  const stripper = createThinkStripper((visibleChunk) => {
    fullVisible += visibleChunk;
    onToken(visibleChunk);
  });

  for await (const part of stream) {
    const delta = part.choices?.[0]?.delta?.content || '';
    if (delta) {
      fullRaw += delta;
      stripper.push(delta);
    }
  }
  stripper.flush();

  const finalAnswer = fullVisible.trim() || stripThinkTags(fullRaw);
  return {
    answer: finalAnswer,
    citations: deduplicateCitations(collectedCitations),
    toolCalls: [...new Set(toolCallsUsed)],
  };
}

function deduplicateCitations(list) {
  const seen = new Set();
  const out = [];
  for (const c of list) {
    const key =
      c.type === 'report'
        ? `r:${c.reportId}:${c.pageNumber}`
        : `m:${c.symbol}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(c);
    }
  }
  return out;
}
