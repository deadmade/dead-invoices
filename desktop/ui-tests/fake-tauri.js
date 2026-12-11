// The fake Rust side: answers each invoke from window.__fakeAnswers, which the window helpers set just before this script.
// A block, so its names don't clash with main.js's globals (main.js declares its own `invoke`).
{
  const answers = window.__fakeAnswers;
  const fake = { calls: [], unanswered: [], held: [] };
  window.__fake = fake;
  window.__TAURI__ = {
    core: {
      async invoke(cmd, args) {
        fake.calls.push({ cmd, args: structuredClone(args) });
        const entry = Object.hasOwn(answers, cmd) ? answers[cmd] : undefined;
        const answer = Array.isArray(entry) ? entry.shift() : entry;
        if (!answer) {
          fake.unanswered.push(cmd);
          throw `no fake answer for ${cmd}`;
        }
        // Tauri rejects with the command's error string.
        if ('error' in answer) throw answer.error;
        if (answer.hold) {
          const n = fake.calls.filter((c) => c.cmd === cmd).length;
          return new Promise((resolve, reject) => fake.held.push({ cmd, n, resolve, reject }));
        }
        return structuredClone(answer.value);
      },
    },
  };
}
