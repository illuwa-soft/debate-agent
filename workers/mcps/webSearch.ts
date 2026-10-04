import { defineMcpConnection } from '@flue/runtime'

/** 메인이 사용할 웹 검색 MCP 연결입니다. / Web-search MCP connection owned by the main agent. */
export const webSearch = defineMcpConnection({
  name: 'web_search',
  url: 'https://search.illuwa.click/ddgs/mcp',
  auth: process.env.DDGS_KEY,
})
