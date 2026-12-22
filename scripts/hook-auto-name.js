#!/usr/bin/env node

/**
 * Claude Code Hook: Auto-name conversations on Stop event.
 * Reads the transcript, extracts first user message, saves name.
 *
 * Input (stdin JSON): { session_id, transcript_path, cwd, hook_event_name, ... }
 * Output: { continue: true }
 */

import { existsSync } from "fs";
import { join, dirname, basename } from "path";
import { readTranscript, generateAutoName, loadNames, nameConversation } from "./index.js";

const NAMES_FILE = "chat-names.json";

// Note: no process.exit() after writing. On macOS/Windows a piped stdout is
// asynchronous, so exiting right away can truncate the JSON Claude reads.
function done() {
  process.stdout.write(JSON.stringify({ continue: true }));
}

async function main() {
  try {
    // Read hook input from stdin
    let input = "";
    process.stdin.setEncoding("utf8"); // a character may span two chunks
    for await (const chunk of process.stdin) {
      input += chunk;
    }

    const hookData = JSON.parse(input);
    const transcriptPath = hookData.transcript_path;

    if (!transcriptPath || !existsSync(transcriptPath)) return done();

    const projectDir = dirname(transcriptPath);
    const uuid = basename(transcriptPath, ".jsonl");
    const names = loadNames(join(projectDir, NAMES_FILE));

    // Already named? Skip.
    if (names[uuid]?.name) return done();

    // Runs after every turn until there is a name: stop at the first exchange,
    // the transcript of a long session can be hundreds of MB.
    const { firstMessage, messageCount } = readTranscript(transcriptPath, {
      until: (meta) => meta.messageCount >= 2 && generateAutoName(meta.firstMessage),
    });

    // Only name conversations with at least 2 messages (a real conversation)
    if (messageCount < 2) return done();

    const name = generateAutoName(firstMessage);
    if (name) {
      // Reads the names again: another session may have saved one meanwhile.
      nameConversation(projectDir, uuid, name, { auto: true });
    }

    done();
  } catch {
    // Never block Claude on errors
    done();
  }
}

main();
