export const MERMAID_FLOWCHART_SNIPPET = `\`\`\`mermaid
flowchart LR
  A[Người dùng] -->|Gửi yêu cầu| B(Gateway API)
  B --> C{Đã xác thực?}
  C -->|Có| D[(Cơ sở dữ liệu)]
  C -->|Chưa| E[Trang đăng nhập]
\`\`\``;

export const MERMAID_SEQUENCE_SNIPPET = `\`\`\`mermaid
sequenceDiagram
  autonumber
  participant U as Trình duyệt
  participant A as API Server
  participant D as Database
  U->>A: Gửi yêu cầu (HTTPS)
  A->>D: Truy vấn dữ liệu
  D-->>A: Trả kết quả JSON
  A-->>U: Phản hồi 200 OK
\`\`\``;

export function stripMarkdownPreview(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
