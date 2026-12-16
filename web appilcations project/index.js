    const notesField = document.querySelector("#notes");
    const summaryField = document.querySelector("#summary");
    const summarizeButton = document.querySelector("#summarizeButton");
    const clearButton = document.querySelector("#clearButton");
    const copyButton = document.querySelector("#copyButton");
    const emailButton = document.querySelector("#emailButton");
    const status = document.querySelector("#status");
    const wordCount = (text) => (text.trim().match(/\S+/g) || []).length;

    const stopWords = new Set(
      "a about after all also am an and any are as at be because been before being between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves".split(" ")
    );

    function splitSentences(text) {
      const cleanText = text.replace(/\s+/g, " ").trim();
      if (!cleanText) return [];
      return cleanText.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g)?.map((sentence) => sentence.trim()).filter(Boolean) || [cleanText];
    }

    function summarize(text, length) {
      const sentences = splitSentences(text);
      if (sentences.length <= 1) return sentences[0] || "";

      const frequencies = new Map();
      for (const word of text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || []) {
        if (!stopWords.has(word) && word.length > 2) {
          frequencies.set(word, (frequencies.get(word) || 0) + 1);
        }
      }

      const maxFrequency = Math.max(1, ...frequencies.values());
      const scored = sentences.map((sentence, index) => {
        const words = sentence.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || [];
        const keywords = words.filter((word) => !stopWords.has(word) && word.length > 2);
        const score = keywords.reduce((total, word) => total + (frequencies.get(word) || 0) / maxFrequency, 0) / Math.max(1, Math.sqrt(words.length));
        return { index, score };
      });

      const ratio = { short: 0.25, balanced: 0.4, detailed: 0.6 }[length];
      const sentenceCount = Math.min(sentences.length, Math.max(1, Math.ceil(sentences.length * ratio)));
      const selected = new Set(scored.sort((a, b) => b.score - a.score).slice(0, sentenceCount).map((item) => item.index));
      return sentences.filter((_, index) => selected.has(index)).join(" ");
    }

    function updateSummaryState() {
      const hasSummary = Boolean(summaryField.value.trim());
      emailButton.disabled = !hasSummary;
      copyButton.disabled = !hasSummary;
      document.querySelector("#summaryCount").textContent = hasSummary ? `${wordCount(summaryField.value)} words` : "";
    }

    notesField.addEventListener("input", () => {
      const count = wordCount(notesField.value);
      document.querySelector("#inputCount").textContent = `${count} ${count === 1 ? "word" : "words"}`;
      summarizeButton.disabled = !notesField.value.trim();
      clearButton.disabled = !notesField.value;
      status.textContent = "";
    });

    summarizeButton.addEventListener("click", () => {
      const result = summarize(notesField.value, document.querySelector("#length").value);
      if (!result) return;
      summaryField.value = result;
      summaryField.readOnly = false;
      document.querySelector("#summaryHint").textContent = "Edit anything you'd like before sending";
      status.textContent = "Summary created. Give it a quick review.";
      updateSummaryState();
    });

    summaryField.addEventListener("input", updateSummaryState);

    clearButton.addEventListener("click", () => {
      notesField.value = "";
      summaryField.value = "";
      summaryField.readOnly = true;
      document.querySelector("#inputCount").textContent = "0 words";
      document.querySelector("#summaryHint").textContent = "Your summary is ready to edit or send";
      status.textContent = "";
      summarizeButton.disabled = true;
      clearButton.disabled = true;
      updateSummaryState();
      notesField.focus();
    });

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryField.value);
        status.textContent = "Summary copied to clipboard.";
      } catch {
        summaryField.focus();
        summaryField.select();
        const copied = document.execCommand("copy");
        status.textContent = copied ? "Summary copied to clipboard." : "Couldn't copy automatically. Select and copy the summary.";
      }
    });

    emailButton.addEventListener("click", () => {
      const subject = document.querySelector("#emailSubject").value.trim() || "My notes summary";
      const body = summaryField.value.trim();
      window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = "Opening your email app…";
    });
