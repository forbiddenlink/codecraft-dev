export type PreviewErrorMessage = {
  type: 'error'
  message: string
}

const MAX_MESSAGE_LENGTH = 2000

/**
 * Makes a string safe to embed inside an inline <script> element: a closing script tag or
 * an HTML comment opener in user code would otherwise end the script early. The escaped
 * forms are equivalent inside JS strings, regexes and comments.
 */
function escapeForInlineScript(code: string): string {
  return code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')
}

/** Escapes CSS so it cannot close the surrounding <style> element. */
function escapeForInlineStyle(css: string): string {
  return css.replace(/<\/(style)/gi, '<\\/$1')
}

/**
 * Builds the srcdoc for the sandboxed preview frame. The frame has an opaque origin, so
 * the child reports errors to the exact parent origin (injected as a JSON string literal)
 * instead of '*'.
 */
export function buildPreviewDocument(
  html: string,
  css: string,
  javascript: string,
  parentOrigin: string
): string {
  const originLiteral = JSON.stringify(parentOrigin).replace(/</g, '\\u003c')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    /* Reset styles */
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      padding: 16px;
      background: #f5f5f5;
    }

    /* User CSS */
    ${escapeForInlineStyle(css)}
  </style>
</head>
<body>
  ${html}
  <script>
    var __parentOrigin = ${originLiteral};
    function __report(message) {
      window.parent.postMessage({ type: 'error', message: String(message) }, __parentOrigin);
    }
    window.onerror = function (msg) {
      __report(msg);
      return false;
    };
  </script>
  <script>
    try {
      ${escapeForInlineScript(javascript)}
    } catch (error) {
      __report(error && error.message ? error.message : error);
    }
  </script>
</body>
</html>`
}

/** Returns the message when it has the expected shape, otherwise null. */
export function parsePreviewMessage(data: unknown): PreviewErrorMessage | null {
  if (typeof data !== 'object' || data === null) return null
  const { type, message } = data as { type?: unknown; message?: unknown }
  if (type !== 'error' || typeof message !== 'string') return null
  return { type, message: message.slice(0, MAX_MESSAGE_LENGTH) }
}
