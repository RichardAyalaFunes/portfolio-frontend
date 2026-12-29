import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

/** Copies `text` to the clipboard and says so for a moment. */
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(text);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                } catch {
                    // Clipboard blocked (insecure context, permissions): nothing useful to show.
                }
            }}
            className="db-btn db-btn--quiet shrink-0"
        >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied' : label}
        </button>
    );
}
