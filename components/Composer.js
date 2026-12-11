"use client";

// components/Composer.js
// A floating rounded card (radius 24px, 1px border, md shadow; the teal focus
// glow is on the card only), an auto-growing textarea (up to 6 lines), a "+"
// attach menu, and a teal send button. Attach and send are both 36px; send
// turns into Stop while waiting.
// Enter sends, Shift+Enter adds a new line. IME composition (e.g. Bangla
// keyboards) is respected: Enter while composing does not send.
//
// Attachments (all disabled when DEMO_ONLY is on):
// - Text file (.txt/.md/.csv, max 100 KB): read with FileReader, masked with
//   analyze(), max 4000 characters. A specific notice lists what was hidden.
// - Image (only if the server allows images): JPEG/PNG max 4 MB, re-encoded to
//   JPEG 1024px (drops EXIF/GPS). A confirm dialog appears before sending.

import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, ImageIcon, ListChecks, Plus, Square, X } from "lucide-react";
import Modal, { modalButton } from "./Modal.js";
import { formatBytes, readTextFile, reencodeImage } from "./imageTools.js";
import {
  checkImageFile,
  checkTextFile,
  describeFindings,
  describeTypedFindings,
  prepareAttachmentText,
  sensitiveFileName,
} from "../lib/attachments.js";
import { analyze } from "../lib/sanitizer.js";
import { MAX_CHARS } from "../lib/chatProvider.js";

const COUNTER_FROM = 800;
const MAX_LINES = 6;

export default function Composer({ onSend, onStop, pending, t, lang, config, onCheckIn }) {
  const [value, setValue] = useState("");
  const [file, setFile] = useState(null); // { name, size, text, findings, truncated, raw }
  const [image, setImageState] = useState(null); // { data, thumbUrl, bytes }
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmImage, setConfirmImage] = useState(false);
  // Rules 12 and 13: privacy warning BEFORE sending (typed personal details or
  // a file name that suggests a private document). { text } or null.
  const [confirmPrivacy, setConfirmPrivacy] = useState(null);
  const [nameWarning, setNameWarning] = useState(null); // kind from sensitiveFileName()
  const [dragOver, setDragOver] = useState(false);
  const ref = useRef(null);
  const imageRef = useRef(null);
  const menuWrapRef = useRef(null);
  const plusRef = useRef(null);
  const textInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const attachDisabled = !config || config.demoOnly;
  const imagesOn = config?.allowImages === true && !config.demoOnly;
  const tooLong = value.length > MAX_CHARS;

  function setImage(next) {
    if (imageRef.current && imageRef.current !== next) URL.revokeObjectURL(imageRef.current.thumbUrl);
    imageRef.current = next;
    setImageState(next);
  }

  // Free the thumbnail URL when the composer goes away.
  useEffect(
    () => () => {
      if (imageRef.current) URL.revokeObjectURL(imageRef.current.thumbUrl);
    },
    [],
  );

  // Attach menu: Escape or a click outside closes it.
  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        plusRef.current?.focus();
      }
    }
    function onPointer(e) {
      if (!menuWrapRef.current?.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [menuOpen]);

  function resize() {
    const el = ref.current;
    if (!el) return;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 24;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, lineHeight * MAX_LINES + 8)}px`;
  }

  async function handleTextFile(f) {
    setError("");
    // Rule 13: warn from the file name at once, also when the type is not supported.
    setNameWarning(sensitiveFileName(f.name));
    const check = checkTextFile({ name: f.name, size: f.size });
    if (!check.ok) {
      setError(check.reason === "size" ? t.fileSizeError : check.reason === "empty" ? t.fileEmpty : t.fileTypeError);
      return;
    }
    try {
      const raw = await readTextFile(f);
      const prepared = prepareAttachmentText(raw);
      if (prepared.text.trim() === "") {
        setError(t.fileEmpty);
        return;
      }
      setFile({ name: f.name.length > 120 ? f.name.slice(-120) : f.name, size: f.size, raw, ...prepared });
    } catch {
      setError(t.fileReadError);
    }
  }

  async function handleImage(f) {
    setError("");
    setNameWarning(sensitiveFileName(f.name));
    if (!imagesOn) {
      setError(t.imagesOff);
      return;
    }
    const check = checkImageFile({ type: f.type, size: f.size });
    if (!check.ok) {
      setError(check.reason === "size" ? t.imageSizeError : t.imageTypeError);
      return;
    }
    try {
      setImage(await reencodeImage(f)); // one image per message: replaces any earlier one
    } catch {
      setError(t.imageReadError);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    if (attachDisabled) return;
    const f = e.dataTransfer?.files?.[0];
    if (!f) return;
    if (f.type.startsWith("image/")) handleImage(f);
    else handleTextFile(f);
  }

  function clearAttachments() {
    setFile(null);
    setImage(null);
    setNameWarning(null);
  }

  function doSend() {
    const typed = value.trim();
    const text = typed || (file ? t.fileOnlyMessage : t.imageOnlyMessage);
    onSend({
      text,
      attachment: file ? { name: file.name, size: file.size, text: file.text } : null,
      rawAttachmentText: file?.raw ?? "",
      image: image ? { data: image.data } : null,
    });
    setValue("");
    setError("");
    clearAttachments();
    requestAnimationFrame(resize);
  }

  /** Privacy warning text for this message, or "" (rules 12 and 13). */
  function privacyWarningText() {
    const parts = [];
    const typed = describeTypedFindings(analyze(value).findings, lang);
    if (typed) parts.push(typed);
    const kind = file ? sensitiveFileName(file.name) : null;
    if (kind) parts.push(t.fileNameWarning[kind]);
    return parts.join(" ");
  }

  function submit() {
    if (pending || tooLong) return;
    if (value.trim() === "" && !file && !image) return;
    const warning = privacyWarningText();
    if (warning) {
      setConfirmPrivacy({ text: warning });
      return;
    }
    continueSend();
  }

  /** After the privacy check: the image confirm (if any), then send. */
  function continueSend() {
    if (image) {
      setConfirmImage(true); // privacy confirmation before any image is sent
      return;
    }
    doSend();
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  const canSend = !pending && !tooLong && (value.trim() !== "" || file || image);
  const notice = file ? describeFindings(file.findings, lang) : "";

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        onDragOver={(e) => {
          if (attachDisabled) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className="relative rounded-input border border-line bg-surface shadow-md transition-[border-color,box-shadow] duration-(--dur) hover:border-line-strong focus-within:border-accent focus-within:shadow-glow focus-within:hover:border-accent"
      >
        {(file || image || error || nameWarning) && (
          <div className="flex flex-col gap-2 px-3.5 pt-3">
            {(file || image) && (
              <ul className="flex flex-wrap gap-2">
                {file && (
                  <li className="flex h-10 max-w-full items-center gap-2 rounded-control border border-line bg-subtle pl-2.5 pr-1 text-caption">
                    <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                    <span className="max-w-[180px] truncate font-medium">{file.name}</span>
                    <span className="text-muted">{formatBytes(file.size)}</span>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      aria-label={t.remove(file.name)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                )}
                {image && (
                  <li className="flex h-10 items-center gap-2 rounded-control border border-line bg-subtle pl-1 pr-1 text-caption">
                    {/* Local object URL of the re-encoded image; next/image does not apply. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.thumbUrl} alt={t.image} className="h-8 w-8 rounded-control object-cover" />
                    <span className="text-muted">{formatBytes(image.bytes)}</span>
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      aria-label={t.removeImage}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                )}
              </ul>
            )}
            {(notice || file?.truncated) && (
              <p className="text-caption text-muted">
                {notice}
                {notice && file?.truncated ? " " : ""}
                {file?.truncated ? t.fileTruncated : ""}
              </p>
            )}
            {nameWarning && (
              <p role="status" className="text-caption text-warning">
                {t.fileNameWarning[nameWarning]}
              </p>
            )}
            {error && (
              <p role="alert" className="text-caption text-danger">
                {error}
              </p>
            )}
          </div>
        )}

        <div className="flex min-h-14 items-end gap-2 p-2.5">
          <div ref={menuWrapRef} className="relative shrink-0">
            <button
              ref={plusRef}
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              disabled={attachDisabled}
              aria-label={t.attach}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-hover hover:text-fg active:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
            </button>
            {menuOpen && (
              <div
                role="menu"
                aria-label={t.attach}
                className="absolute bottom-full left-0 z-40 mb-2 w-72 animate-pop-in rounded-card border border-line bg-surface p-1 shadow-md"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    textInputRef.current?.click();
                  }}
                  className="flex w-full items-start gap-2.5 rounded-control px-2.5 py-2 text-left hover:bg-hover"
                >
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                  <span>
                    <span className="block text-item font-medium">{t.uploadText}</span>
                    <span className="block text-caption text-muted">{t.uploadTextHint}</span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!imagesOn}
                  onClick={() => {
                    setMenuOpen(false);
                    imageInputRef.current?.click();
                  }}
                  className="flex w-full items-start gap-2.5 rounded-control px-2.5 py-2 text-left enabled:hover:bg-hover disabled:cursor-not-allowed"
                >
                  <ImageIcon className={`mt-0.5 h-4 w-4 shrink-0 text-muted`} aria-hidden />
                  <span>
                    <span className={`block text-item font-medium ${imagesOn ? "" : "text-muted"}`}>{t.uploadImage}</span>
                    <span className="block text-caption text-muted">{imagesOn ? t.uploadImageHint : t.imagesOff}</span>
                  </span>
                </button>
                {/* G1: the optional check-in is reachable from here at any time. */}
                {onCheckIn && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onCheckIn();
                    }}
                    className="flex w-full items-start gap-2.5 rounded-control border-t border-line px-2.5 py-2 text-left hover:bg-hover"
                  >
                    <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                    <span>
                      <span className="block text-item font-medium">{t.checkInAction}</span>
                      <span className="block text-caption text-muted">{t.checkInMenuHint}</span>
                    </span>
                  </button>
                )}
              </div>
            )}
            <input
              ref={textInputRef}
              type="file"
              accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
              className="hidden"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) handleTextFile(f);
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) handleImage(f);
              }}
            />
          </div>

          <textarea
            id="chat-input"
            ref={ref}
            rows={1}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              resize();
            }}
            onKeyDown={handleKeyDown}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            aria-describedby={tooLong ? "chat-input-limit" : undefined}
            className="min-h-6 flex-1 resize-none self-center border-0 bg-transparent py-1.5 text-body text-fg shadow-none outline-none ring-0 placeholder:text-faint focus:outline-none focus:ring-0 focus-visible:outline-none"
          />

          {value.length > COUNTER_FROM && (
            <span
              className={`mb-1.5 shrink-0 text-caption tabular-nums ${tooLong ? "font-medium text-danger" : "text-muted"}`}
            >
              {value.length}/{MAX_CHARS}
            </span>
          )}

          {pending ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={t.stop}
              title={t.stop}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-fg text-app transition-opacity hover:opacity-85"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label={t.send}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                canSend ? "bg-primary text-primary-fg hover:bg-primary-hover" : "cursor-not-allowed bg-surface-3 text-faint"
              }`}
            >
              <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden />
            </button>
          )}
        </div>

        {tooLong && (
          <p id="chat-input-limit" role="alert" className="px-4 pb-2 text-caption text-danger">
            {t.tooLong(MAX_CHARS)}
          </p>
        )}

        {dragOver && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-input border-2 border-dashed border-accent bg-accent-soft text-item font-medium">
            {t.dropHere}
          </div>
        )}
      </form>

      {confirmPrivacy && (
        <Modal
          title={t.privacyConfirmTitle}
          onClose={() => setConfirmPrivacy(null)}
          actions={
            <>
              <button
                type="button"
                className={modalButton.secondary}
                onClick={() => {
                  setConfirmPrivacy(null);
                  ref.current?.focus();
                }}
              >
                {t.privacyEdit}
              </button>
              <button
                type="button"
                className={modalButton.primary}
                onClick={() => {
                  setConfirmPrivacy(null);
                  continueSend();
                }}
              >
                {t.privacySend}
              </button>
            </>
          }
        >
          <p>{confirmPrivacy.text}</p>
        </Modal>
      )}

      {confirmImage && (
        <Modal
          title={t.imageConfirmTitle}
          onClose={() => setConfirmImage(false)}
          actions={
            <>
              <button
                type="button"
                className={modalButton.secondary}
                onClick={() => {
                  setImage(null);
                  setConfirmImage(false);
                }}
              >
                {t.removeImage}
              </button>
              <button
                type="button"
                className={modalButton.primary}
                onClick={() => {
                  setConfirmImage(false);
                  doSend();
                }}
              >
                {t.sendAnyway}
              </button>
            </>
          }
        >
          <p>{t.imageConfirmText}</p>
        </Modal>
      )}
    </>
  );
}
