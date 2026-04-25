import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

const TEXT_MIME_TYPES = new Set([
  'text/plain', 'text/markdown', 'text/csv', 'text/html',
  'application/json', 'application/xml', 'text/xml',
]);

export interface DocumentSummary {
  title: string;
  details: string;
}

export function isSupportedMime(mimetype: string): boolean {
  return mimetype === 'application/pdf' || TEXT_MIME_TYPES.has(mimetype) || mimetype.startsWith('text/');
}

export async function summarizeDocument(
  buffer: Buffer,
  mimetype: string,
  filename: string,
): Promise<DocumentSummary> {
  const isPdf = mimetype === 'application/pdf';

  const userContent: Anthropic.MessageParam['content'] = [
    {
      type: 'text',
      text: `Analyze the uploaded file "${filename}" and return a JSON object with exactly two fields:
- "title": a concise, descriptive title for the document (max 10 words)
- "details": a clear summary of the document's content, key points, and purpose (2–4 sentences)

Respond with only the raw JSON object, no markdown fences.`,
    },
  ];

  if (isPdf) {
    userContent.push({
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: buffer.toString('base64'),
      },
    } as Anthropic.DocumentBlockParam);
  } else {
    userContent.push({ type: 'text', text: `File contents:\n\n${buffer.toString('utf-8')}` });
  }

  const stream = client.messages.stream({
    model: 'claude-opus-4-7',
    max_tokens: 1024,
    messages: [{ role: 'user', content: userContent }],
  });

  const message = await stream.finalMessage();
  const textBlock = message.content.find((b): b is Anthropic.TextBlock => b.type === 'text');

  if (!textBlock) throw new Error('No text response from AI.');

  return JSON.parse(textBlock.text) as DocumentSummary;
}
