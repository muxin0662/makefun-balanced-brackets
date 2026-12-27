// Balanced brackets checker.
// For each input line, writes "true" when every bracket opened on that line
// is closed later on the same line, brackets closing in the reverse order
// they opened; otherwise writes "false". Only the six bracket characters
// ( ) [ ] { } count; every other character is ignored. The empty string
// is balanced. One verdict per line, in input order, each followed by LF.
//
// Two modes (the make.fun grader uses the second):
//   node main.ts <path>   read that text file, write one verdict per line
//                         to stdout
//   node main.ts          read the single file in the input directory,
//                         write the verdicts to <same id>.out in the output
//                         directory. Outside a container the grader hands
//                         those directories over as MAKEFUN_INPUT_DIR and
//                         MAKEFUN_OUTPUT_DIR (grade-local --driver process);
//                         inside the server container they are /input and
//                         /output, so the variables fall back to those.
//                         An entry that opens /input itself scores 0 on the
//                         process driver, hence the variables are read here.
// A line ends at LF (0x0A) and nowhere else. A last line with no LF is
// still a line. A file ending in LF has no extra line. An empty input
// still produces an (empty) output file. Exit code 0.
import * as fs from "node:fs";
import * as path from "node:path";

const OPEN_TO_CLOSE: Record<string, string> = {
  "(": ")",
  "[": "]",
  "{": "}",
};

function isBalanced(lineText: string): boolean {
  const stack: string[] = [];
  for (let i = 0; i < lineText.length; i++) {
    const ch = lineText[i];
    const close = OPEN_TO_CLOSE[ch];
    if (close !== undefined) {
      stack.push(close);
    } else if (ch === ")" || ch === "]" || ch === "}") {
      if (stack.length === 0 || stack.pop() !== ch) return false;
    }
    // Every other character is ignored.
  }
  return stack.length === 0;
}

function checkBytes(input: Buffer): Buffer {
  const out: string[] = [];
  let start = 0;
  while (start < input.length) {
    const lf = input.indexOf(0x0a, start);
    const end = lf === -1 ? input.length : lf;
    const line = input.subarray(start, end);
    // The file is UTF-8; brackets are ASCII, so decoding is lossless here.
    out.push(isBalanced(line.toString("utf8")) ? "true" : "false");
    if (lf === -1) break;
    start = lf + 1;
  }
  return Buffer.from(out.length === 0 ? "" : out.join("\n") + "\n", "utf8");
}

function main(): void {
  const arg = process.argv[2];
  if (arg !== undefined) {
    const input = fs.readFileSync(arg);
    process.stdout.write(checkBytes(input));
    return;
  }
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const names = fs.readdirSync(inputDir).filter((n) => n.endsWith(".in"));
  if (names.length !== 1) {
    throw new Error(`expected exactly one .in file in ${inputDir}, found ${names.length}`);
  }
  const id = names[0].slice(0, -".in".length);
  const input = fs.readFileSync(path.join(inputDir, names[0]));
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, `${id}.out`), checkBytes(input));
}

main();
