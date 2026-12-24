import React, { useRef, useState, useEffect } from 'react';
import {
  Pilcrow,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Link as LinkIcon,
  Minus,
  Image as ImageIcon,
  Code,
  Paperclip,
  ChevronDown,
} from 'lucide-react';

export const EMAIL_TOKENS = [
  { key: '{{name}}', label: '[client] Client name' },
  { key: '{{company}}', label: '[client] Company name' },
  { key: '{{city}}', label: '[client] City' },
  { key: '{{section}}', label: '[client] Section' },
  { key: '{{contact}}', label: '[client] Contact / Email' },
  { key: '{{outreachDate}}', label: '[outreach] Outreach date' },
  { key: '{{nextFollowUp}}', label: '[outreach] Next follow up' },
  { key: '{{website}}', label: '[client] Website link' },
];

export function resolveTokensInHtml(html = '', client = null) {
  if (!html) return '';
  const values = {
    '{{name}}': client?.clientName || 'there',
    '{{company}}': client?.companyName || 'your company',
    '{{city}}': client?.cityName || '',
    '{{section}}': client?.section || '',
    '{{contact}}': client?.contactInfo || '',
    '{{outreachDate}}': client?.outreachDate || '',
    '{{nextFollowUp}}': client?.nextFollowUp || '',
    '{{website}}': client?.websiteLink || '',
  };

  // Replace token pill spans first: <span ... data-token="{{name}}" ...>...</span>
  let result = html.replace(
    /<span[^>]*data-token="([^"]+)"[^>]*>.*?<\/span>/gi,
    (_, tokenKey) => values[tokenKey] ?? tokenKey
  );

  // Also replace any raw {{...}} tokens
  Object.entries(values).forEach(([k, v]) => {
    result = result.replaceAll(k, v);
  });

  return result;
}

export default function RichEmailEditor({
  value = '',
  onChange,
  placeholder = 'Write your message here...',
  user = null,
}) {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const [showTokens, setShowTokens] = useState(false);
  const [showSignatures, setShowSignatures] = useState(false);
  const [sourceMode, setSourceMode] = useState(false);
  const lastExternalValue = useRef(value);

  // Sync external value changes (e.g., applying a template or opening edit modal)
  useEffect(() => {
    if (!sourceMode && editorRef.current && value !== lastExternalValue.current) {
      editorRef.current.innerHTML = value || '';
      lastExternalValue.current = value;
    }
  }, [value, sourceMode]);

  useEffect(() => {
    if (!sourceMode && editorRef.current && !editorRef.current.innerHTML && value) {
      editorRef.current.innerHTML = value;
      lastExternalValue.current = value;
    }
  }, [sourceMode, value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastExternalValue.current = html;
    onChange(html);
  };

  const exec = (cmd, arg = null) => {
    if (sourceMode) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const insertHtmlAtCursor = (htmlSnippet) => {
    if (sourceMode) {
      const next = `${value || ''}${htmlSnippet}`;
      lastExternalValue.current = next;
      onChange(next);
      return;
    }
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const el = document.createElement('div');
      el.innerHTML = htmlSnippet;
      const frag = document.createDocumentFragment();
      let node;
      let lastNode;
      while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else if (editorRef.current) {
      editorRef.current.innerHTML += htmlSnippet;
    }
    emitChange();
  };

  const handleInsertToken = (token) => {
    const pill = `<span class="editor-token-pill" data-token="${token.key}" contenteditable="false">${token.label}</span>&nbsp;`;
    insertHtmlAtCursor(pill);
    setShowTokens(false);
  };

  const handleInsertSignature = (type) => {
    const senderName = user?.name || 'Admin';
    const senderEmail = user?.email || '';
    const senderPhone = user?.phone || '';

    let sigHtml = '';
    if (type === 'standard') {
      sigHtml = `<br><br>Best regards,<br><strong>${senderName}</strong><br>DBVertex<br>${
        senderEmail ? `<a href="mailto:${senderEmail}">${senderEmail}</a><br>` : ''
      }${senderPhone ? `${senderPhone}` : ''}`;
    } else if (type === 'short') {
      sigHtml = `<br><br>Warm regards,<br><strong>${senderName}</strong>`;
    } else {
      sigHtml = `<br><br>Have a great day,<br><strong>${senderName}</strong><br>DBVertex Solutions<br>${
        senderPhone ? `Phone: ${senderPhone}<br>` : ''
      }${senderEmail ? `Email: ${senderEmail}` : ''}`;
    }
    insertHtmlAtCursor(sigHtml);
    setShowSignatures(false);
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (e.g. https://example.com):');
    if (url) {
      const safeUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      exec('createLink', safeUrl);
    }
  };

  const handleInsertImage = () => {
    const url = window.prompt('Enter Image URL:');
    if (url) {
      insertHtmlAtCursor(`<img src="${url}" alt="image" style="max-width:100%;border-radius:4px;" />`);
    }
  };

  const handleAttachFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    insertHtmlAtCursor(
      `<span class="editor-attach-pill" contenteditable="false">📎 ${file.name}</span>&nbsp;`
    );
    e.target.value = '';
  };

  return (
    <div className="rich-editor">
      {/* Toolbar */}
      <div className="rich-toolbar">
        <button
          type="button"
          className="rt-btn"
          title="Paragraph"
          onClick={() => exec('formatBlock', 'P')}
        >
          <Pilcrow size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Bold"
          onClick={() => exec('bold')}
        >
          <Bold size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Italic"
          onClick={() => exec('italic')}
        >
          <Italic size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Underline"
          onClick={() => exec('underline')}
        >
          <Underline size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Strikethrough"
          onClick={() => exec('strikeThrough')}
        >
          <Strikethrough size={14} />
        </button>

        <span className="rt-sep" />

        <button
          type="button"
          className="rt-btn"
          title="Bulleted List"
          onClick={() => exec('insertUnorderedList')}
        >
          <List size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Numbered List"
          onClick={() => exec('insertOrderedList')}
        >
          <ListOrdered size={14} />
        </button>

        <span className="rt-sep" />

        <button
          type="button"
          className="rt-btn"
          title="Insert Link"
          onClick={handleInsertLink}
        >
          <LinkIcon size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Horizontal Line"
          onClick={() => exec('insertHorizontalRule')}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Insert Image URL"
          onClick={handleInsertImage}
        >
          <ImageIcon size={14} />
        </button>
        <button
          type="button"
          className={`rt-btn ${sourceMode ? 'active' : ''}`}
          title="Toggle HTML Source"
          onClick={() => setSourceMode((v) => !v)}
        >
          <Code size={14} />
        </button>
        <button
          type="button"
          className="rt-btn"
          title="Attach File Reference"
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={14} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={handleAttachFile}
        />

        {/* Quick + Client Name button */}
        <button
          type="button"
          className="rt-pill-btn"
          style={{
            background: '#ecfdf5',
            borderColor: '#10b981',
            color: '#047857',
            marginLeft: 4,
          }}
          title="Insert Client Name at cursor"
          onClick={() => handleInsertToken(EMAIL_TOKENS[0])}
        >
          + CLIENT NAME
        </button>

        {/* INSERT TOKEN dropdown */}
        <div className="rt-dropdown-wrap">
          <button
            type="button"
            className="rt-pill-btn"
            onClick={() => {
              setShowTokens((v) => !v);
              setShowSignatures(false);
            }}
          >
            INSERT TOKEN
            <ChevronDown size={12} />
          </button>
          {showTokens && (
            <div className="rt-dropdown-menu">
              {EMAIL_TOKENS.map((tok) => (
                <button
                  key={tok.key}
                  type="button"
                  className="rt-dropdown-item"
                  onClick={() => handleInsertToken(tok)}
                >
                  <span className="editor-token-pill-preview">{tok.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SIGNATURES dropdown */}
        <div className="rt-dropdown-wrap">
          <button
            type="button"
            className="rt-pill-btn"
            onClick={() => {
              setShowSignatures((v) => !v);
              setShowTokens(false);
            }}
          >
            SIGNATURES
            <ChevronDown size={12} />
          </button>
          {showSignatures && (
            <div className="rt-dropdown-menu right">
              <button
                type="button"
                className="rt-dropdown-item"
                onClick={() => handleInsertSignature('standard')}
              >
                Standard Signature ({user?.name || 'Admin'})
              </button>
              <button
                type="button"
                className="rt-dropdown-item"
                onClick={() => handleInsertSignature('short')}
              >
                Short Sign-off
              </button>
              <button
                type="button"
                className="rt-dropdown-item"
                onClick={() => handleInsertSignature('full')}
              >
                Full Business Signature
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editable Content Area */}
      {sourceMode ? (
        <textarea
          className="rich-source-area"
          value={value}
          onChange={(e) => {
            lastExternalValue.current = e.target.value;
            onChange(e.target.value);
          }}
          placeholder="<p>HTML message body...</p>"
        />
      ) : (
        <div
          ref={editorRef}
          className="rich-content"
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emitChange}
          onClick={() => {
            if (showTokens) setShowTokens(false);
            if (showSignatures) setShowSignatures(false);
          }}
        />
      )}
    </div>
  );
}
