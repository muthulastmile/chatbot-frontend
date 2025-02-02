import { z } from 'zod';
import { tool } from 'ai';

const RAG_ENDPOINT = process.env.RAG_ENDPOINT || 'https://jbz134huy84cn1-8888.proxy.runpod.net/query2';

export const queryRag = tool({
  description: 'Query the RAG database for relevant information',
  parameters: z.object({
    query: z.string().describe('The query to search for in the RAG database'),
  }),
  execute: async ({ query }) => {
    try {
      console.log(`Querying RAG database at ${RAG_ENDPOINT}`);
      
      const response = await fetch(RAG_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: query }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`RAG database query failed with status ${response.status}: ${errorText}`);
        throw new Error(`Failed to query RAG database: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error querying RAG database:', error);
      return {
        error: 'Failed to query RAG database',
        details: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  },
}); 