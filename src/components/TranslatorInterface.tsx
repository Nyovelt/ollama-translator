"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANGUAGES, DEFAULT_MODE, MODES } from "@/types/translator";
import { diffWords } from "@/lib/diff";
import {
  MdSwapHoriz,
  MdTranslate,
  MdContentCopy,
  MdVolumeUp,
  MdCompareArrows,
} from "react-icons/md";

const MAX_INPUT = 5000;

const TranslatorInterface: React.FC = () => {
  const [mode, setMode] = useState(DEFAULT_MODE);
  const [sourceText, setSourceText] = useState("");
  const [resultText, setResultText] = useState("");
  // The input the current result was produced from (for the diff view).
  const [resultSource, setResultSource] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("en");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [copied, setCopied] = useState<"source" | "result" | null>(null);

  const isTranslate = mode.needsTargetLang;

  const handleSubmit = useCallback(async () => {
    if (!sourceText.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);

    const body: Record<string, string> = {
      text: sourceText,
      mode: mode.code,
      sourceLang,
    };
    if (isTranslate) body.targetLang = targetLang;

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `${mode.name} failed`);
      }

      setResultText(data.result ?? data.translatedText ?? "");
      setResultSource(sourceText);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : `${mode.name} failed`;
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [sourceText, isLoading, mode, sourceLang, targetLang, isTranslate]);

  // Ctrl/Cmd+Enter submits from the textarea.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSubmit]);

  const handleModeChange = (code: string) => {
    const next = MODES.find((m) => m.code === code);
    if (!next || next.code === mode.code) return;
    setMode(next);
    setResultText("");
    setResultSource("");
    setError(null);
    setShowDiff(false);
  };

  const handleSwapLanguages = () => {
    if (!isTranslate || sourceLang === "auto") return;
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(resultText);
    setResultText(sourceText);
    setResultSource(resultText);
  };

  // Rewriting modes: take the result as the new input for another pass.
  const handleUseAsInput = () => {
    if (!resultText) return;
    setSourceText(resultText);
    setResultText("");
    setResultSource("");
    setShowDiff(false);
  };

  const handleCopyText = async (text: string, which: "source" | "result") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1200);
    } catch {
      /* clipboard unavailable (e.g. insecure context); ignore */
    }
  };

  const handleSpeakText = (text: string, lang: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    if (lang !== "auto") utterance.lang = lang;
    speechSynthesis.speak(utterance);
  };

  const diffOps = useMemo(
    () => (showDiff && resultText ? diffWords(resultSource, resultText) : []),
    [showDiff, resultSource, resultText]
  );

  const changeCount = useMemo(
    () => diffOps.filter((op) => op.type !== "equal").length,
    [diffOps]
  );

  const sourceLabel =
    DEFAULT_LANGUAGES.find((l) => l.code === sourceLang)?.name || "Source";
  const outputLabel = isTranslate
    ? DEFAULT_LANGUAGES.find((l) => l.code === targetLang)?.name ||
      mode.outputTitle
    : mode.outputTitle;
  const resultLang = isTranslate ? targetLang : sourceLang;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MdTranslate className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-gray-900">
              Ollama Translate
            </h1>
          </div>
          <div className="text-sm text-gray-500">
            Server-side LLM translation &amp; editing
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Mode tabs */}
        <div className="flex justify-center mb-2">
          <div
            role="tablist"
            aria-label="Mode"
            className="inline-flex rounded-lg border border-gray-300 bg-white p-1 shadow-sm"
          >
            {MODES.map((m) => {
              const active = m.code === mode.code;
              return (
                <button
                  key={m.code}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleModeChange(m.code)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    active
                      ? "bg-blue-500 text-white shadow"
                      : "text-gray-600 hover:text-blue-600 hover:bg-blue-50"
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-center text-sm text-gray-500 mb-6">
          {mode.description}
        </p>

        {/* Language Selection */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            aria-label={isTranslate ? "Source language" : "Text language"}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {DEFAULT_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.code === "auto" && !isTranslate
                  ? "Keep input language (auto)"
                  : lang.name}
              </option>
            ))}
          </select>

          {isTranslate && (
            <>
              <button
                onClick={handleSwapLanguages}
                disabled={sourceLang === "auto"}
                className={`p-2 rounded-lg transition-colors ${
                  sourceLang === "auto"
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-gray-600 hover:text-blue-500 hover:bg-blue-50"
                }`}
                title="Swap languages"
              >
                <MdSwapHoriz className="w-6 h-6" />
              </button>

              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                aria-label="Target language"
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DEFAULT_LANGUAGES.filter((lang) => lang.code !== "auto").map(
                  (lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  )
                )}
              </select>
            </>
          )}
        </div>

        {/* Editor */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Source Text */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-medium text-gray-700">{sourceLabel}</h3>
              <div className="flex gap-2">
                {sourceText && (
                  <>
                    <button
                      onClick={() => handleCopyText(sourceText, "source")}
                      className="p-1 text-gray-500 hover:text-gray-700"
                      title={copied === "source" ? "Copied" : "Copy text"}
                    >
                      <MdContentCopy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleSpeakText(sourceText, sourceLang)}
                      className="p-1 text-gray-500 hover:text-gray-700"
                      title="Listen"
                    >
                      <MdVolumeUp className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder={
                isTranslate
                  ? "Enter text to translate..."
                  : `Paste text to ${mode.action.toLowerCase()}...`
              }
              className="w-full h-64 p-4 resize-none focus:outline-none"
              maxLength={MAX_INPUT}
            />
            <div className="p-4 border-t flex items-center justify-between">
              <span className="text-sm text-gray-500">
                {sourceText.length}/{MAX_INPUT}
                <span className="hidden sm:inline text-gray-400">
                  {" "}
                  · Ctrl+Enter
                </span>
              </span>
              <button
                onClick={handleSubmit}
                disabled={!sourceText.trim() || isLoading}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  !sourceText.trim() || isLoading
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-500 text-white hover:bg-blue-600"
                }`}
              >
                {isLoading ? mode.busy : mode.action}
              </button>
            </div>
          </div>

          {/* Result */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-medium text-gray-700">{outputLabel}</h3>
              <div className="flex gap-2 items-center">
                {resultText && !isTranslate && (
                  <button
                    onClick={() => setShowDiff((v) => !v)}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded-md border transition-colors ${
                      showDiff
                        ? "bg-blue-50 border-blue-300 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:bg-gray-50"
                    }`}
                    title="Highlight what changed"
                  >
                    <MdCompareArrows className="w-4 h-4" />
                    {showDiff ? `Changes (${changeCount})` : "Show changes"}
                  </button>
                )}
                {resultText && (
                  <>
                    <button
                      onClick={() => handleCopyText(resultText, "result")}
                      className="p-1 text-gray-500 hover:text-gray-700"
                      title={copied === "result" ? "Copied" : "Copy result"}
                    >
                      <MdContentCopy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleSpeakText(resultText, resultLang)}
                      className="p-1 text-gray-500 hover:text-gray-700"
                      title="Listen"
                    >
                      <MdVolumeUp className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="h-64 p-4 overflow-y-auto">
              {error ? (
                <div className="text-red-500 text-sm">
                  <p className="font-medium">{mode.name} error:</p>
                  <p>{error}</p>
                </div>
              ) : showDiff && resultText ? (
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {diffOps.map((op, i) =>
                    op.type === "equal" ? (
                      <span key={i}>{op.text}</span>
                    ) : op.type === "insert" ? (
                      <ins
                        key={i}
                        className="bg-green-100 text-green-900 no-underline rounded-sm"
                      >
                        {op.text}
                      </ins>
                    ) : (
                      <del
                        key={i}
                        className="bg-red-100 text-red-800 rounded-sm"
                      >
                        {op.text}
                      </del>
                    )
                  )}
                </p>
              ) : (
                <p className="text-gray-700 whitespace-pre-wrap">
                  {resultText ||
                    (isLoading
                      ? mode.busy
                      : `${mode.outputTitle} will appear here`)}
                </p>
              )}
            </div>
            {resultText && !isTranslate && !error && (
              <div className="p-3 border-t flex justify-end">
                <button
                  onClick={handleUseAsInput}
                  className="text-sm text-blue-600 hover:text-blue-800"
                  title="Move the result into the input box for another pass"
                >
                  Use as input →
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default TranslatorInterface;
