import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import api from '../api.js'
import { useJournal } from '../context/JournalContext.jsx'
import LogoMark from './LogoMark.jsx'

/* ─── CSS injection ─── */
let _ltInj = false
function injectLtCss() {
  if (_ltInj) return
  _ltInj = true
  const el = document.createElement('style')
  el.textContent = `
/* ── TradeLogger wizard (lt- prefix) ── */
.lt-win {
  width: 580px;
  max-height: calc(100vh - 64px);
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 0 rgba(255,255,255,0.04) inset,
              0 0 0 1px rgba(255,255,255,0.02),
              0 24px 60px rgba(0,0,0,0.6),
              0 60px 140px rgba(0,0,0,0.5);
  animation: lt-winIn 0.35s cubic-bezier(.2,.7,.2,1);
}
@keyframes lt-winIn {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* header */
.lt-hd {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 14px 11px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-tertiary);
  user-select: none;
}
.lt-hd-l { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
.lt-wordmark {
  display: inline-flex; align-items: baseline;
  font-size: 13.5px; font-weight: 600; letter-spacing: -0.01em;
}
.lt-wordmark span:first-child { color: var(--green-dark); }
.lt-wordmark .lt-wm2 { color: var(--green); }
.lt-sep { width: 1px; height: 14px; background: var(--border); margin: 0 4px; flex: none; }
.lt-title { font-weight: 500; font-size: 12.5px; color: var(--text-secondary); }
.lt-step-label {
  font-size: 10.5px; color: var(--text-muted); font-family: var(--mono);
  margin-left: auto; padding-left: 10px;
  white-space: nowrap; text-transform: uppercase; letter-spacing: 0.06em;
}
.lt-hd-r { display: flex; gap: 4px; flex: none; }
.lt-win-btn {
  width: 22px; height: 22px; border-radius: 4px; border: none;
  background: transparent; color: var(--text-muted);
  display: grid; place-items: center; cursor: pointer;
}
.lt-win-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

/* progress bar */
.lt-prog {
  display: flex; align-items: center; gap: 22px;
  padding: 12px 16px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-secondary);
}
.lt-pseg {
  display: flex; align-items: center; gap: 8px;
  color: var(--text-muted); font-size: 11.5px; font-weight: 500;
  font-family: var(--mono); letter-spacing: 0.02em; cursor: default;
}
.lt-pseg.lt-done { cursor: pointer; color: var(--green); }
.lt-pseg.lt-now  { color: var(--text-primary); }
.lt-pdot {
  width: 18px; height: 18px; border-radius: 50%;
  border: 1px solid var(--border); background: var(--bg-tertiary);
  display: grid; place-items: center; font-size: 10px; font-weight: 600;
  flex: none; transition: all 0.2s;
}
.lt-pseg.lt-done .lt-pdot {
  background: var(--green); border-color: var(--green); color: #001;
}
.lt-pseg.lt-now .lt-pdot {
  background: var(--bg-secondary); border-color: var(--green); color: var(--green);
  box-shadow: 0 0 0 3px rgba(29,158,117,0.18);
}
.lt-pl {
  letter-spacing: 0.04em; text-transform: uppercase; font-size: 10.5px;
}

/* body */
.lt-body {
  flex: 1; overflow-y: auto; min-height: 0;
}
.lt-body::-webkit-scrollbar { width: 6px; }
.lt-body::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

/* step */
.lt-step {
  padding: 20px 24px 22px;
  display: flex; flex-direction: column; gap: 18px;
  animation: lt-stepIn 0.28s ease;
}
@keyframes lt-stepIn {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* coach prompt */
.lt-coach {
  display: flex; gap: 10px; padding: 12px 14px;
  background: linear-gradient(135deg, rgba(29,158,117,0.06), rgba(29,158,117,0.02));
  border: 1px solid rgba(29,158,117,0.25);
  border-radius: 8px; color: var(--green); align-items: flex-start;
}
.lt-coach svg { margin-top: 1px; flex: none; }
.lt-coach-q { margin: 0; color: var(--text-primary); font-size: 13.5px; font-weight: 500; line-height: 1.35; }
.lt-coach-s { margin: 4px 0 0; color: var(--text-secondary); font-size: 12px; line-height: 1.4; }

/* fields */
.lt-fld { display: flex; flex-direction: column; gap: 6px; }
.lt-fld-full { width: 100%; }
.lt-fld-l {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: 11px; color: var(--text-secondary); font-weight: 500;
  text-transform: uppercase; letter-spacing: 0.06em;
}
.lt-fld-hint {
  color: var(--text-muted); font-weight: 400; text-transform: none;
  letter-spacing: 0; font-family: var(--mono); font-size: 10.5px;
}

/* number input */
.lt-num {
  display: flex; align-items: center; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 6px;
  transition: border-color 0.15s, background 0.15s; overflow: hidden;
}
.lt-num:focus-within {
  border-color: var(--green);
  box-shadow: 0 0 0 3px rgba(29,158,117,0.12);
}
.lt-num-px { padding: 0 0 0 10px; color: var(--text-muted); font-family: var(--mono); font-size: 12px; }
.lt-num-sx { padding: 0 10px 0 4px; color: var(--text-muted); font-family: var(--mono); font-size: 11px; }
.lt-num-i {
  flex: 1; border: none; outline: none; background: transparent;
  color: var(--text-primary); font-family: var(--mono); font-size: 14px;
  padding: 9px 10px; min-width: 0; font-weight: 500;
}

/* date input */
.lt-dt {
  background: var(--bg-tertiary); border: 1px solid var(--border);
  border-radius: 6px; padding: 9px 10px; color: var(--text-primary);
  font-family: var(--mono); font-size: 13px; outline: none; width: 100%;
  color-scheme: dark;
}
.lt-dt:focus { border-color: var(--green); }

/* instrument search */
.lt-ins-wrap { position: relative; }
.lt-ins-i {
  width: 100%; padding: 9px 36px 9px 12px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 6px;
  color: var(--text-primary); font-family: var(--mono); font-size: 14px;
  font-weight: 600; letter-spacing: 0.02em; outline: none;
  transition: border-color 0.15s;
}
.lt-ins-i:focus { border-color: var(--green); }
.lt-ins-ico {
  position: absolute; right: 12px; top: 50%;
  transform: translateY(-50%); color: var(--text-muted); pointer-events: none;
}
.lt-ins-clear {
  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  width: 22px; height: 22px; border: none; border-radius: 4px;
  background: transparent; color: var(--text-muted); font-size: 16px; line-height: 1; cursor: pointer;
}
.lt-ins-clear:hover { background: var(--bg-hover); color: var(--text-primary); }
.lt-ins-pop {
  position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 20;
  background: var(--bg-tertiary); border: 1px solid var(--border);
  border-radius: 6px; overflow: hidden;
}
.lt-ins-row {
  width: 100%; display: flex; align-items: baseline; gap: 10px;
  padding: 8px 12px; border: none; background: transparent;
  color: var(--text-primary); text-align: left; font-size: 12px; cursor: pointer;
}
.lt-ins-row:hover { background: var(--bg-hover); }
.lt-ins-sym { font-family: var(--mono); font-weight: 600; }
.lt-ins-name { color: var(--text-muted); font-size: 11px; }
.lt-ins-recent {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 6px;
}
.lt-ins-recent-l {
  color: var(--text-muted); font-size: 10.5px; font-family: var(--mono);
  text-transform: uppercase; letter-spacing: 0.08em; margin-right: 2px;
}

/* direction */
.lt-dir { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.lt-dir-b {
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
  padding: 12px 14px; border: 1px solid var(--border); border-radius: 8px;
  background: var(--bg-tertiary); color: var(--text-secondary);
  cursor: pointer; transition: all 0.15s; text-align: left;
}
.lt-dir-b svg { color: var(--text-muted); }
.lt-dir-b > span:nth-of-type(1) { font-weight: 600; font-size: 13.5px; color: var(--text-primary); }
.lt-dir-b .lt-dir-s { font-size: 11px; color: var(--text-muted); font-weight: 400; }
.lt-dir-b:hover { background: var(--bg-hover); }
.lt-dir-b.lt-dir-on.lt-long {
  border-color: var(--green); background: rgba(29,158,117,0.08);
  box-shadow: 0 0 0 3px rgba(29,158,117,0.10);
}
.lt-dir-b.lt-dir-on.lt-long svg,
.lt-dir-b.lt-dir-on.lt-long > span:nth-of-type(1) { color: var(--green); }
.lt-dir-b.lt-dir-on.lt-short {
  border-color: var(--red); background: rgba(248,81,73,0.08);
  box-shadow: 0 0 0 3px rgba(248,81,73,0.10);
}
.lt-dir-b.lt-dir-on.lt-short svg,
.lt-dir-b.lt-dir-on.lt-short > span:nth-of-type(1) { color: var(--red); }

/* chips */
.lt-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.lt-chip {
  padding: 6px 11px; background: var(--bg-tertiary);
  border: 1px solid var(--border); color: var(--text-secondary);
  border-radius: 999px; font-size: 12px; font-weight: 500;
  cursor: pointer; transition: all 0.12s;
}
.lt-chip:hover { background: var(--bg-hover); color: var(--text-primary); }
.lt-chip.lt-chip-on {
  background: rgba(29,158,117,0.12); border-color: var(--green); color: var(--green);
}
.lt-chip-good.lt-chip-on {
  background: rgba(29,158,117,0.12); border-color: var(--green); color: var(--green);
}
.lt-chip-bad.lt-chip-on {
  background: rgba(248,81,73,0.10); border-color: var(--red); color: var(--red);
}

/* confidence dots */
.lt-conf { display: flex; align-items: center; gap: 6px; }
.lt-conf-d {
  width: 28px; height: 28px; border: none; background: transparent;
  display: grid; place-items: center; padding: 0; border-radius: 4px; cursor: pointer;
}
.lt-conf-d span {
  width: 12px; height: 12px; border-radius: 50%;
  background: transparent; border: 1.5px solid var(--border);
  display: block; transition: all 0.15s;
}
.lt-conf-d:hover span { border-color: var(--text-muted); }
.lt-conf-d.lt-conf-on span {
  background: var(--green); border-color: var(--green);
  box-shadow: 0 0 0 2px rgba(29,158,117,0.18);
}
.lt-conf-l { margin-left: 12px; color: var(--text-secondary); font-size: 11.5px; font-style: italic; }

/* mindset grid */
.lt-mind-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
.lt-mind-grid > .lt-fld {
  padding: 12px 14px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 8px; gap: 10px;
}
.lt-mind-grid > .lt-fld:nth-child(1) { border-left: 2px solid var(--green); }
.lt-mind-grid > .lt-fld:nth-child(2) { border-left: 2px solid var(--red); }
.lt-mind-grid > .lt-fld .lt-fld-l > span:first-child {
  color: var(--text-primary); font-size: 11.5px;
  text-transform: none; letter-spacing: 0.01em; font-weight: 600;
}
@media (max-width: 600px) { .lt-mind-grid { grid-template-columns: 1fr; } }

/* execution layout */
.lt-exec-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

/* labeled sections */
.lt-sect { display: flex; flex-direction: column; gap: 10px; }
.lt-sect-l {
  display: flex; align-items: baseline; gap: 8px;
  font-size: 10.5px; color: var(--text-secondary); font-weight: 600;
  font-family: var(--mono); letter-spacing: 0.1em; text-transform: uppercase;
  padding-bottom: 2px;
}
.lt-sect-l em {
  font-style: normal; font-weight: 400; text-transform: none;
  letter-spacing: 0.02em; color: var(--text-muted); font-size: 10.5px;
}
.lt-sect-body {
  display: flex; flex-direction: column; gap: 12px;
  padding: 14px 16px 16px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 8px;
}

/* risk-reward */
.lt-rr {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; background: var(--bg-primary);
  border: 1px solid var(--border); border-radius: 6px;
  gap: 12px; flex-wrap: wrap;
}
.lt-rr-meta { display: flex; align-items: baseline; gap: 10px; }
.lt-rr-k {
  font-size: 10.5px; color: var(--text-muted); font-family: var(--mono);
  text-transform: uppercase; letter-spacing: 0.08em;
}
.lt-rr-v {
  font-family: var(--mono); font-size: 15px; font-weight: 600; color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}
.lt-rr-v.lt-good { color: var(--green); }
.lt-rr-v.lt-ok   { color: var(--text-primary); }
.lt-rr-v.lt-bad  { color: var(--red); }
.lt-rr-tag {
  font-size: 10.5px; font-weight: 600; padding: 3px 9px;
  border-radius: 999px; border: 1px solid;
  font-family: var(--mono); letter-spacing: 0.02em;
}
.lt-rr-tag.lt-good { color: var(--green); border-color: rgba(29,158,117,0.4); background: rgba(29,158,117,0.08); }
.lt-rr-tag.lt-ok   { color: var(--text-secondary); border-color: var(--border); background: var(--bg-hover); }
.lt-rr-tag.lt-bad  { color: var(--red); border-color: rgba(248,81,73,0.4); background: rgba(248,81,73,0.08); }

/* optional toggle */
.lt-opt-toggle {
  display: inline-flex; align-items: center; gap: 8px; align-self: flex-start;
  padding: 7px 8px 7px 12px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 999px;
  color: var(--text-secondary); font-size: 12px; font-weight: 500;
  transition: all 0.15s; cursor: pointer;
}
.lt-opt-toggle:hover { color: var(--text-primary); border-color: var(--text-muted); }
.lt-opt-toggle svg { color: var(--text-muted); transition: color 0.15s; }
.lt-opt-toggle.lt-on {
  color: var(--green); border-color: rgba(29,158,117,0.5);
  background: rgba(29,158,117,0.06);
}
.lt-opt-toggle.lt-on svg { color: var(--green); }
.lt-opt-sw {
  width: 26px; height: 14px; background: var(--bg-hover);
  border-radius: 999px; border: 1px solid var(--border);
  position: relative; flex: none; transition: background 0.2s, border-color 0.2s;
}
.lt-opt-toggle.lt-on .lt-opt-sw { background: var(--green); border-color: var(--green); }
.lt-opt-knob {
  position: absolute; top: 1px; left: 1px; width: 10px; height: 10px;
  border-radius: 50%; background: var(--text-secondary);
  transition: transform 0.2s cubic-bezier(.4,1.4,.5,1), background 0.2s;
}
.lt-opt-toggle.lt-on .lt-opt-knob { background: #fff; transform: translateX(12px); }

/* metrics row */
.lt-metrics {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
  padding: 14px 16px; background: var(--bg-tertiary);
  border-radius: 8px; border: 1px solid var(--border);
}
.lt-mt { display: flex; flex-direction: column; gap: 4px; }
.lt-mt + .lt-mt { padding-left: 12px; border-left: 1px solid var(--border); }
.lt-mt-l {
  font-size: 10px; color: var(--text-muted); text-transform: uppercase;
  letter-spacing: 0.08em; font-family: var(--mono);
}
.lt-mt-v {
  font-size: 16px; font-weight: 600; font-family: var(--mono);
  color: var(--text-primary); letter-spacing: -0.01em;
}
.lt-mt.lt-good .lt-mt-v { color: var(--green); }
.lt-mt.lt-bad  .lt-mt-v { color: var(--red); }

/* price ladder */
.lt-ladder {
  position: relative; width: 100%; height: 280px;
  background: var(--bg-tertiary); border: 1px solid var(--border);
  border-radius: 8px; overflow: hidden;
}
.lt-ladder-spine {
  position: absolute; left: 50%; top: 8%; bottom: 8%;
  width: 2px; background: var(--border); transform: translateX(-50%);
}
.lt-ladder-empty {
  height: 280px; background: var(--bg-tertiary);
  border: 1px dashed var(--border); border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-muted); font-size: 12px; font-style: italic;
}
.lt-lz {
  position: absolute; left: 50%; width: 80px; transform: translateX(-50%);
  pointer-events: none;
}
.lt-lm-tick {
  position: absolute; left: calc(50% - 24px); width: 48px;
  height: 0; border-top-width: 1.5px; border-top-style: solid;
  pointer-events: none;
}
.lt-lm-dot {
  position: absolute; left: calc(50% - 4px); width: 8px; height: 8px;
  border-radius: 50%; background: currentColor;
  transform: translateY(-50%); pointer-events: none;
}
.lt-lm-leader {
  position: absolute; left: calc(50% - 1px); width: 1.5px;
  background: currentColor; opacity: 0.4; pointer-events: none;
}
.lt-lm {
  position: absolute; right: 8px;
  transform: translateY(-50%); pointer-events: none;
}
.lt-lm-tag {
  display: inline-flex; align-items: baseline; gap: 5px;
  padding: 3px 7px; border: 1px solid; border-radius: 4px;
  background: var(--bg-secondary); font-family: var(--mono);
  font-size: 10.5px; white-space: nowrap;
}
.lt-lm-tag b { font-weight: 700; font-size: 9px; letter-spacing: 0.06em; }
.lt-lm-v { font-weight: 600; font-size: 11px; }
.lt-lm-tag em { font-style: normal; opacity: 0.65; font-size: 9.5px; }

/* rules */
.lt-rules { display: flex; flex-direction: column; gap: 6px; }
.lt-rule {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px;
  background: var(--bg-tertiary); border: 1px solid var(--border);
  border-radius: 6px; cursor: pointer; font-size: 13px;
  color: var(--text-secondary); transition: all 0.15s;
}
.lt-rule:hover { border-color: var(--border); color: var(--text-primary); }
.lt-rule input { display: none; }
.lt-rule-box {
  width: 16px; height: 16px; border: 1.5px solid var(--border);
  border-radius: 4px; display: grid; place-items: center; flex: none;
  background: var(--bg-primary); color: transparent; transition: all 0.15s;
}
.lt-rule.lt-rule-on {
  border-color: var(--green); background: rgba(29,158,117,0.06); color: var(--text-primary);
}
.lt-rule.lt-rule-on .lt-rule-box {
  background: var(--green); border-color: var(--green); color: #001;
}

/* textarea */
.lt-ta {
  width: 100%; padding: 10px 12px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 6px; color: var(--text-primary);
  font-family: inherit; font-size: 13px; resize: vertical; outline: none;
  line-height: 1.5; transition: border-color 0.15s;
}
.lt-ta::placeholder { color: var(--text-muted); font-style: italic; }
.lt-ta:focus {
  border-color: var(--green);
  box-shadow: 0 0 0 3px rgba(29,158,117,0.10);
}

/* readout */
.lt-readout {
  padding: 9px 12px; background: var(--bg-tertiary);
  border: 1px dashed var(--border); border-radius: 6px;
  color: var(--text-secondary); font-family: var(--mono); font-size: 13px;
}

/* footer */
.lt-ft {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-top: 1px solid var(--border);
  background: var(--bg-tertiary); gap: 12px;
}
.lt-ft-l { display: flex; align-items: center; gap: 14px; min-width: 0; }
.lt-ft-r { display: flex; align-items: center; gap: 8px; flex: none; }
.lt-lk {
  background: none; border: none; color: var(--text-muted); font-size: 12px;
  padding: 4px 0; text-decoration: underline; text-underline-offset: 3px;
  text-decoration-color: var(--border); cursor: pointer; font-family: inherit;
}
.lt-lk:hover { color: var(--text-secondary); }
.lt-ft-pnl {
  font-size: 11.5px; color: var(--text-secondary); font-family: var(--mono);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.lt-ft-pnl b { color: var(--text-primary); font-weight: 600; }
.lt-ft-pnl em { font-style: normal; color: var(--text-muted); }
.lt-ft-pnl.lt-good b { color: var(--green); }
.lt-ft-pnl.lt-bad  b { color: var(--red); }

.lt-btn-primary {
  padding: 9px 16px; background: var(--green); color: #fff; border: none;
  border-radius: 6px; font-weight: 600; font-size: 13px; transition: all 0.12s;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
  font-family: inherit;
}
.lt-btn-primary:hover:not(:disabled) { filter: brightness(1.1); }
.lt-btn-primary:active { transform: translateY(1px); }
.lt-btn-primary:disabled { opacity: 0.35; cursor: not-allowed; }
.lt-btn-ghost {
  padding: 9px 14px; background: transparent; color: var(--text-secondary);
  border: 1px solid var(--border); border-radius: 6px;
  font-size: 13px; font-weight: 500; cursor: pointer; font-family: inherit;
}
.lt-btn-ghost:hover { color: var(--text-primary); background: var(--bg-hover); }

/* success */
.lt-success { padding: 28px 24px 18px; text-align: center; animation: lt-stepIn 0.45s ease; }
.lt-success-tick {
  width: 64px; height: 64px; border-radius: 50%;
  background: rgba(29,158,117,0.12); color: var(--green);
  display: grid; place-items: center; margin: 0 auto 14px;
  box-shadow: 0 0 0 8px rgba(29,158,117,0.06);
  animation: lt-tickIn 0.5s cubic-bezier(.2,1.4,.4,1);
}
@keyframes lt-tickIn {
  from { transform: scale(0.5); opacity: 0; }
  to   { transform: scale(1); opacity: 1; }
}
.lt-success h3 {
  margin: 0 0 6px; font-size: 19px; font-weight: 600;
  letter-spacing: -0.01em; color: var(--text-primary);
}
.lt-success-sub {
  margin: 0 auto 18px; color: var(--text-secondary);
  font-size: 13px; line-height: 1.5; max-width: 400px;
}
.lt-trade-card {
  text-align: left; padding: 14px 16px; background: var(--bg-tertiary);
  border: 1px solid var(--border); border-radius: 8px;
  max-width: 420px; margin: 0 auto;
  display: flex; flex-direction: column; gap: 10px;
}
.lt-tc-row {
  display: flex; align-items: center; gap: 10px;
  font-family: var(--mono); font-size: 12.5px;
}
.lt-tc-row.lt-tc-prices { color: var(--text-secondary); }
.lt-tc-row.lt-tc-prices em {
  font-style: normal; color: var(--text-muted); font-size: 10px;
  text-transform: uppercase; letter-spacing: 0.08em; margin-right: 4px;
}
.lt-tc-date { color: var(--text-muted); font-size: 11px; }
.lt-tc-ins  { font-weight: 600; color: var(--text-primary); }
.lt-tc-badge {
  font-size: 10.5px; padding: 2px 8px; border-radius: 4px;
  border: 1px solid; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;
}
.lt-tc-long  { border-color: #1a3a5c; color: #5aabdd; }
.lt-tc-short { border-color: #5c2a1a; color: #dd8a5a; }
.lt-tc-arrow { color: var(--text-muted); }
.lt-tc-qty   { color: var(--text-muted); margin-left: auto; font-size: 11.5px; }
.lt-tc-foot  { padding-top: 8px; border-top: 1px dashed var(--border); }
.lt-tc-pnl   { font-size: 15px; font-weight: 600; }
.lt-tc-pnl.lt-good { color: var(--green); }
.lt-tc-pnl.lt-bad  { color: var(--red); }
.lt-tc-r     { color: var(--text-secondary); font-size: 11.5px; }
.lt-tc-out {
  margin-left: auto; font-size: 10.5px; padding: 2px 8px; border-radius: 4px;
  border: 1px solid; text-transform: uppercase; font-weight: 600; letter-spacing: 0.05em;
}
.lt-tc-win  { border-color: #0f3d28; color: var(--green); }
.lt-tc-loss { border-color: #5c1a1a; color: var(--red); }
.lt-tc-tags { display: flex; gap: 5px; flex-wrap: wrap; padding-top: 4px; border-top: 1px dashed var(--border); }
.lt-tc-tag {
  font-family: var(--mono); font-size: 10px; padding: 2px 7px;
  background: var(--bg-primary); border: 1px solid var(--border);
  border-radius: 3px; color: var(--text-secondary);
  text-transform: uppercase; letter-spacing: 0.04em;
}
.lt-tc-tag-em { color: var(--green); border-color: rgba(29,158,117,0.3); }
.lt-success-actions {
  display: flex; gap: 8px; justify-content: center; margin-top: 22px;
}
.lt-btn-go {
  padding: 9px 16px; background: transparent; color: var(--green);
  border: 1px solid rgba(29,158,117,0.4); border-radius: 6px;
  font-weight: 600; font-size: 13px; text-decoration: none; cursor: pointer;
  font-family: inherit;
}
.lt-btn-go:hover { background: rgba(29,158,117,0.1); }

/* page wrapper (standalone mode) */
.lt-page-wrap { padding: 24px; display: flex; flex-direction: column; gap: 20px; }
.lt-page-win { width: 580px; max-width: 100%; }

/* error banner */
.lt-err {
  padding: 10px 14px; background: rgba(248,81,73,0.1);
  border: 1px solid rgba(248,81,73,0.3); border-radius: 6px;
  color: var(--red); font-size: 12.5px;
}

/* ── Mobile responsive overrides ── */
@media (max-width: 640px) {
  /* Full-screen bottom sheet on mobile */
  .lt-win {
    width: 100vw !important;
    max-width: 100vw !important;
    max-height: 96vh !important;
    border-radius: 16px 16px 0 0 !important;
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
  }

  /* Compact header */
  .lt-hd { padding: 10px 12px; }
  .lt-sep { display: none; }
  .lt-step-label { display: none; }

  /* Scrollable compact progress bar */
  .lt-prog {
    gap: 6px; padding: 8px 12px;
    overflow-x: auto; flex-wrap: nowrap;
  }
  .lt-pseg { gap: 5px; }
  .lt-pl { font-size: 9.5px; letter-spacing: 0; }

  /* Smaller step padding */
  .lt-step { padding: 14px 14px 16px; gap: 14px; }

  /* Stack all 2-col grids */
  .lt-exec-row { grid-template-columns: 1fr; }
  .lt-mind-grid { grid-template-columns: 1fr; }
  .lt-dir { grid-template-columns: 1fr 1fr; }

  /* Metrics: 3 cols still but tighter */
  .lt-metrics {
    grid-template-columns: repeat(3, 1fr);
    padding: 10px 12px; gap: 8px;
  }
  .lt-mt + .lt-mt { padding-left: 8px; }
  .lt-mt-v { font-size: 14px; }

  /* Compact footer */
  .lt-ft { padding: 10px 12px; gap: 8px; }
  .lt-ft-l { display: none; }
  .lt-ft-r { width: 100%; justify-content: space-between; }
  .lt-btn-primary { flex: 1; justify-content: center; }
  .lt-btn-ghost { flex: none; }

  /* Ladder shorter on mobile */
  .lt-ladder { height: 200px; }
  .lt-ladder-empty { height: 200px; }

  /* Success screen */
  .lt-success { padding: 20px 14px 14px; }
  .lt-success-actions { flex-direction: column; }
  .lt-btn-go { width: 100%; text-align: center; }

  /* Standalone page mode */
  .lt-page-wrap { padding: 0; }
  .lt-page-win { width: 100%; }
}
`
  document.head.appendChild(el)
}

/* ─── constants ─── */
const INSTRUMENTS = [
  { sym: 'RELIANCE',   name: 'Reliance Industries' },
  { sym: 'TCS',        name: 'Tata Consultancy' },
  { sym: 'HDFCBANK',   name: 'HDFC Bank' },
  { sym: 'INFY',       name: 'Infosys' },
  { sym: 'ICICIBANK',  name: 'ICICI Bank' },
  { sym: 'BAJAJFINSV', name: 'Bajaj Finserv' },
  { sym: 'SBIN',       name: 'State Bank of India' },
  { sym: 'BTC/INR',    name: 'Bitcoin · INR' },
  { sym: 'NIFTY',      name: 'Nifty 50 Index' },
  { sym: 'BANKNIFTY',  name: 'Bank Nifty Index' },
]
const RECENT = ['RELIANCE', 'TCS', 'NIFTY', 'BANKNIFTY']
const SETUPS = [
  'EMA + S/R', 'Breakout', 'Trendline', 'Pullback',
  'Range reversal', 'Opening drive', 'Gap fade', 'News',
]
const EMOTIONS = [
  { k: 'Calm',        good: true },
  { k: 'Patient',     good: true },
  { k: 'Confident',   good: true },
  { k: 'Disciplined', good: true },
  { k: 'Hesitant',    good: false },
  { k: 'FOMO',        good: false },
  { k: 'Greedy',      good: false },
  { k: 'Anxious',     good: false },
  { k: 'Frustrated',  good: false },
  { k: 'Revengey',    good: false },
]
const RULES = [
  { k: 'confirmed',   label: 'Waited for setup confirmation' },
  { k: 'sized',       label: 'Sized position per plan' },
  { k: 'honoredStop', label: 'Honored the stop loss' },
  { k: 'tookTarget',  label: 'Took planned target (or trailed)' },
  { k: 'noRevenge',   label: 'No revenge trades' },
]
const CONF_LABELS = ['', 'Coin flip', 'Hopeful', 'Solid plan', 'High conviction', 'Best setup all month']

/* ─── helpers ─── */
const USD_INR = 85   // Delta Exchange rate: 1 USD = ₹85
const currSym = (c) => c === 'USD' ? '$' : '₹'
const toINR   = (val, currency, rate = USD_INR) => currency === 'USD' ? parseFloat(val) * parseFloat(rate || USD_INR) : parseFloat(val)

const fmtAmt = (n, currency = 'INR') => {
  if (n === null || n === undefined || isNaN(n)) return '—'
  const sign = n < 0 ? '−' : ''
  const abs  = Math.abs(n)
  if (currency === 'USD') {
    return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  return sign + '₹' + abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

// backward-compat alias
const inr = (n) => fmtAmt(n, 'INR')

function computeMetrics(t) {
  const e = parseFloat(t.entry), x = parseFloat(t.exit), q = parseFloat(t.qty)
  const s = parseFloat(t.stop)
  const rate = parseFloat(t.usdRate) || USD_INR
  let fees = parseFloat(t.fees) || 0
  if (t.feeCurrency === 'USD' && t.currency === 'INR') fees = fees * rate
  else if (t.feeCurrency === 'INR' && t.currency === 'USD') fees = fees / rate
  let pnl = null, r = null, win = null
  if (!isNaN(e) && !isNaN(x) && !isNaN(q)) {
    pnl = (t.direction === 'Long' ? (x - e) : (e - x)) * q - fees
    win = pnl >= 0
  }
  if (!isNaN(e) && !isNaN(x) && !isNaN(s)) {
    const risk = Math.abs(e - s)
    if (risk > 0) r = (t.direction === 'Long' ? (x - e) : (e - x)) / risk
  }
  return { pnl, r, win }
}

/* ─── sub-components ─── */
function LtField({ label, hint, children, full }) {
  return (
    <label className={'lt-fld' + (full ? ' lt-fld-full' : '')}>
      <span className="lt-fld-l">
        <span>{label}</span>
        {hint ? <span className="lt-fld-hint">{hint}</span> : null}
      </span>
      {children}
    </label>
  )
}

function LtNumInput({ value, onChange, prefix, suffix, placeholder }) {
  return (
    <div className="lt-num">
      {prefix && <span className="lt-num-px">{prefix}</span>}
      <input
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
        className="lt-num-i"
      />
      {suffix && <span className="lt-num-sx">{suffix}</span>}
    </div>
  )
}

function LtChip({ active, children, onClick, tone }) {
  return (
    <button
      type="button"
      className={'lt-chip' + (active ? ' lt-chip-on' : '') + (tone ? ' lt-chip-' + tone : '')}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function CoachLine({ text, sub }) {
  return (
    <div className="lt-coach">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
      </svg>
      <div>
        <p className="lt-coach-q">{text}</p>
        {sub && <p className="lt-coach-s">{sub}</p>}
      </div>
    </div>
  )
}

/* ─── Step 1: Setup ─── */
function Step1({ t, set }) {
  const [q, setQ] = useState('')
  const filt = useMemo(() =>
    q ? INSTRUMENTS.filter(i =>
      i.sym.toLowerCase().includes(q.toLowerCase()) ||
      i.name.toLowerCase().includes(q.toLowerCase())
    ) : []
  , [q])

  return (
    <div className="lt-step">
      <CoachLine
        text="What did you trade, and what was your edge today?"
        sub="Be honest — were you reading the chart, or chasing a feeling?"
      />

      {/* Currency selector */}
      <LtField label="Currency">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Pill toggle */}
          <div style={{
            display: 'inline-flex', padding: 3,
            background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
            borderRadius: 999, gap: 2,
          }}>
            {[
              { v: 'INR', flag: '🇮🇳', label: 'INR' },
              { v: 'USD', flag: '🇺🇸', label: 'USD' },
            ].map(opt => {
              const active = t.currency === opt.v
              return (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => set({ currency: opt.v })}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '6px 14px', border: 'none', cursor: 'pointer',
                    borderRadius: 999, fontFamily: 'var(--mono)', fontSize: 12.5,
                    fontWeight: 600, whiteSpace: 'nowrap', transition: 'all 0.18s',
                    background: active ? 'var(--green)' : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary)',
                    boxShadow: active ? '0 2px 8px rgba(29,158,117,0.35)' : 'none',
                  }}
                >
                  <span style={{ fontSize: 14 }}>{opt.flag}</span>
                  {opt.label}
                </button>
              )
            })}
          </div>

          {/* USD rate input — shown only when USD selected */}
          {t.currency === 'USD' && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 12px', background: 'var(--bg-tertiary)',
              border: '1px solid var(--border)', borderRadius: 8,
            }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)', whiteSpace: 'nowrap' }}>
                1 USD =
              </span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>₹</span>
              <input
                type="text" inputMode="decimal"
                value={t.usdRate}
                onChange={e => set({ usdRate: e.target.value.replace(/[^0-9.]/g, '') })}
                style={{
                  width: 56, border: 'none', outline: 'none', background: 'transparent',
                  fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600,
                  color: 'var(--text-primary)', padding: 0,
                }}
              />
            </div>
          )}
        </div>
      </LtField>

      <LtField label="Date">
        <input
          type="date"
          value={t.date}
          onChange={e => set({ date: e.target.value })}
          className="lt-dt"
        />
      </LtField>

      <LtField label="Instrument" hint={t.instrument ? null : 'type or pick from recent'} full>
        <div className="lt-ins-wrap">
          <input
            className="lt-ins-i"
            type="text"
            autoFocus
            value={t.instrument || q}
            placeholder="Search e.g. RELI, BTC, NIFTY…"
            onChange={e => { setQ(e.target.value.toUpperCase()); set({ instrument: '' }) }}
          />
          {t.instrument ? (
            <button className="lt-ins-clear" type="button" onClick={() => { set({ instrument: '' }); setQ('') }}>×</button>
          ) : (
            <svg className="lt-ins-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          )}
          {q && filt.length > 0 && !t.instrument && (
            <div className="lt-ins-pop">
              {filt.slice(0, 5).map(i => (
                <button key={i.sym} type="button" className="lt-ins-row" onClick={() => { set({ instrument: i.sym }); setQ('') }}>
                  <span className="lt-ins-sym">{i.sym}</span>
                  <span className="lt-ins-name">{i.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {!t.instrument && !q && (
          <div className="lt-ins-recent">
            <span className="lt-ins-recent-l">Recent</span>
            {RECENT.map(s => (
              <LtChip key={s} onClick={() => set({ instrument: s })}>{s}</LtChip>
            ))}
          </div>
        )}
      </LtField>

      <LtField label="Direction" full>
        <div className="lt-dir">
          <button
            type="button"
            className={'lt-dir-b' + (t.direction === 'Long' ? ' lt-dir-on lt-long' : '')}
            onClick={() => set({ direction: 'Long' })}
          >
            <svg width="14" height="14" viewBox="0 0 16 16"><path d="M3 11 L8 5 L13 11 Z" fill="currentColor"/></svg>
            <span>Long</span>
            <span className="lt-dir-s">bought to open</span>
          </button>
          <button
            type="button"
            className={'lt-dir-b' + (t.direction === 'Short' ? ' lt-dir-on lt-short' : '')}
            onClick={() => set({ direction: 'Short' })}
          >
            <svg width="14" height="14" viewBox="0 0 16 16"><path d="M3 5 L8 11 L13 5 Z" fill="currentColor"/></svg>
            <span>Short</span>
            <span className="lt-dir-s">sold to open</span>
          </button>
        </div>
      </LtField>

      <LtField label="Setup" hint="what was your edge?" full>
        <div className="lt-chips">
          {SETUPS.map(s => (
            <LtChip key={s} active={t.setupTag === s} onClick={() => set({ setupTag: t.setupTag === s ? '' : s })}>{s}</LtChip>
          ))}
        </div>
      </LtField>

      <LtField label="Pre-trade confidence" hint={`${t.confidence}/5`} full>
        <div className="lt-conf">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} type="button" className={'lt-conf-d' + (n <= t.confidence ? ' lt-conf-on' : '')} onClick={() => set({ confidence: n })}>
              <span />
            </button>
          ))}
          <span className="lt-conf-l">{CONF_LABELS[t.confidence]}</span>
        </div>
      </LtField>
    </div>
  )
}

/* ─── Price ladder ─── */
function PriceLadder({ t, m }) {
  const e = parseFloat(t.entry), x = parseFloat(t.exit)
  const s = parseFloat(t.stop), tg = parseFloat(t.target)
  const vals = [e, x, s, tg].filter(v => !isNaN(v))
  if (vals.length < 2) return (
    <div className="lt-ladder-empty">
      <span>Add prices to see the ladder</span>
    </div>
  )

  const lo = Math.min(...vals), hi = Math.max(...vals)
  const pad = (hi - lo) * 0.22 || 1
  const top = hi + pad, bot = lo - pad
  const yPct = (v) => ((top - v) / (top - bot)) * 100

  const exitSub = m.pnl !== null
    ? (m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)
    : null

  const raw = [
    { key: 'tgt',   v: tg, label: 'TGT',   color: 'var(--green)',        dash: true,  sub: null },
    { key: 'exit',  v: x,  label: 'EXIT',  color: m.win ? 'var(--green)' : 'var(--red)', dash: false, sub: exitSub },
    { key: 'entry', v: e,  label: 'ENTRY', color: 'var(--text-primary)',  dash: false, sub: t.direction === 'Long' ? '↑' : '↓' },
    { key: 'stop',  v: s,  label: 'STOP',  color: 'var(--red)',           dash: true,  sub: null },
  ].filter(mk => !isNaN(mk.v))
   .map(mk => ({ ...mk, priceY: yPct(mk.v) }))
   .sort((a, b) => a.priceY - b.priceY)

  const minGap = 15
  const tagYs = []
  raw.forEach((mk, i) => {
    let ty = mk.priceY
    if (i > 0 && ty - tagYs[i - 1] < minGap) ty = tagYs[i - 1] + minGap
    tagYs.push(ty)
  })
  const maxTagY = 100 - minGap / 2
  if (tagYs[tagYs.length - 1] > maxTagY) {
    const shift = tagYs[tagYs.length - 1] - maxTagY
    for (let i = tagYs.length - 1; i >= 0; i--) {
      tagYs[i] -= shift
      if (i > 0 && tagYs[i] - tagYs[i - 1] >= minGap) break
    }
  }

  const zoneTop  = !isNaN(e) && !isNaN(x) ? Math.min(yPct(e), yPct(x)) : null
  const zoneH    = !isNaN(e) && !isNaN(x) ? Math.abs(yPct(e) - yPct(x)) : 0
  const riskTop  = !isNaN(e) && !isNaN(s) ? Math.min(yPct(e), yPct(s)) : null
  const riskH    = !isNaN(e) && !isNaN(s) ? Math.abs(yPct(e) - yPct(s)) : 0

  return (
    <div className="lt-ladder">
      <div className="lt-ladder-spine" />
      {zoneTop !== null && (
        <span className="lt-lz" style={{
          top: zoneTop + '%', height: zoneH + '%',
          background: m.win ? 'rgba(29,158,117,0.13)' : 'rgba(248,81,73,0.13)',
          borderLeft: '2px solid ' + (m.win ? 'var(--green)' : 'var(--red)'),
        }} />
      )}
      {riskTop !== null && (
        <span className="lt-lz" style={{
          top: riskTop + '%', height: riskH + '%',
          background: 'rgba(248,81,73,0.07)',
        }} />
      )}
      {raw.map((mk, i) => {
        const tagY = tagYs[i]
        const offset = tagY - mk.priceY
        return (
          <div key={mk.key}>
            <span className="lt-lm-tick" style={{ top: mk.priceY + '%', color: mk.color, borderTopStyle: mk.dash ? 'dashed' : 'solid' }} />
            <span className="lt-lm-dot" style={{ top: mk.priceY + '%', color: mk.color }} />
            {Math.abs(offset) > 0.5 && (
              <span className="lt-lm-leader" style={{
                top: Math.min(mk.priceY, tagY) + '%',
                height: Math.abs(offset) + '%',
                background: mk.color,
              }} />
            )}
            <div className="lt-lm" style={{ top: tagY + '%' }}>
              <span className="lt-lm-tag" style={{ color: mk.color, borderColor: mk.color }}>
                <b>{mk.label}</b>
                <span className="lt-lm-v">{mk.v.toLocaleString('en-IN')}</span>
                {mk.sub && <em>{mk.sub}</em>}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ─── Step 2: Execution ─── */
function Step2({ t, set }) {
  const [showTimes, setShowTimes] = useState(false)
  const m = computeMetrics(t)

  const hold = (() => {
    if (!t.entryTime || !t.exitTime) return null
    const [eh, em2] = t.entryTime.split(':').map(Number)
    const [xh, xm] = t.exitTime.split(':').map(Number)
    let mins = (xh * 60 + xm) - (eh * 60 + em2)
    if (mins < 0) mins += 24 * 60
    const h = Math.floor(mins / 60), mm = mins % 60
    return h ? `${h}h ${mm}m` : `${mm}m`
  })()

  const rr = (() => {
    const e = parseFloat(t.entry), s = parseFloat(t.stop), tg = parseFloat(t.target)
    if (isNaN(e) || isNaN(s) || isNaN(tg)) return null
    const risk = Math.abs(e - s), reward = Math.abs(tg - e)
    if (risk === 0) return null
    return reward / risk
  })()

  const rrClass = rr === null ? '' : rr >= 2 ? 'lt-good' : rr >= 1 ? 'lt-ok' : 'lt-bad'
  const rrLabel = rr === null ? '' : rr >= 2 ? 'Strong setup' : rr >= 1 ? 'Acceptable' : 'Below 1:1 — risky'

  return (
    <div className="lt-step">
      <CoachLine
        text="Did the market do what you expected?"
        sub="Plug in the levels — we'll compute the rest."
      />

      <button
        type="button"
        className={'lt-opt-toggle' + (showTimes ? ' lt-on' : '')}
        onClick={() => setShowTimes(v => !v)}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
        </svg>
        <span>Track entry &amp; exit times</span>
        <span className="lt-opt-sw"><span className="lt-opt-knob" /></span>
      </button>

      <div className="lt-sect">
        <span className="lt-sect-l">Executed</span>
        <div className="lt-sect-body">
          <div className="lt-exec-row">
            <LtField label="Entry">
              <LtNumInput value={t.entry} onChange={v => set({ entry: v })} prefix={currSym(t.currency)} placeholder="2200" />
            </LtField>
            {showTimes ? (
              <LtField label="Entry time">
                <input type="time" value={t.entryTime} onChange={e => set({ entryTime: e.target.value })} className="lt-dt" />
              </LtField>
            ) : (
              <LtField label="Exit">
                <LtNumInput value={t.exit} onChange={v => set({ exit: v })} prefix={currSym(t.currency)} placeholder="2400" />
              </LtField>
            )}
          </div>
          {showTimes && (
            <div className="lt-exec-row">
              <LtField label="Exit">
                <LtNumInput value={t.exit} onChange={v => set({ exit: v })} prefix={currSym(t.currency)} placeholder="2400" />
              </LtField>
              <LtField label="Exit time">
                <input type="time" value={t.exitTime} onChange={e => set({ exitTime: e.target.value })} className="lt-dt" />
              </LtField>
            </div>
          )}
          <div className="lt-exec-row">
            <LtField label="Quantity">
              <LtNumInput value={t.qty} onChange={v => set({ qty: v })} placeholder="5" suffix="qty" />
            </LtField>
            {showTimes && hold && (
              <LtField label="Hold time">
                <div className="lt-readout">{hold}</div>
              </LtField>
            )}
          </div>
        </div>
      </div>

      <div className="lt-sect">
        <span className="lt-sect-l">Plan <em>set before entry</em></span>
        <div className="lt-sect-body">
          <div className="lt-exec-row">
            <LtField label="Stop loss">
              <LtNumInput value={t.stop} onChange={v => set({ stop: v })} prefix={currSym(t.currency)} placeholder="2150" />
            </LtField>
            <LtField label="Target">
              <LtNumInput value={t.target} onChange={v => set({ target: v })} prefix={currSym(t.currency)} placeholder="2450" />
            </LtField>
          </div>
          <div className="lt-exec-row">
            <LtField label="Fees / Brokerage" hint="optional">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LtNumInput value={t.fees} onChange={v => set({ fees: v })} prefix={currSym(t.feeCurrency || 'INR')} placeholder="0" />
                <div style={{ display: 'flex', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
                  {[{ v: 'INR', label: '₹' }, { v: 'USD', label: '$' }].map((opt) => (
                    <button key={opt.v} type="button"
                      onClick={() => set({ feeCurrency: opt.v })}
                      style={{
                        padding: '5px 9px', fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer',
                        background: (t.feeCurrency || 'INR') === opt.v ? 'var(--accent)' : 'transparent',
                        color: (t.feeCurrency || 'INR') === opt.v ? '#fff' : 'var(--text-muted)',
                        transition: 'background 0.15s, color 0.15s',
                      }}
                    >{opt.label}</button>
                  ))}
                </div>
              </div>
            </LtField>
          </div>
          <div className="lt-rr">
            <div className="lt-rr-meta">
              <span className="lt-rr-k">Planned Risk : Reward</span>
              <span className={'lt-rr-v ' + rrClass}>
                {rr === null ? '—' : `1 : ${rr.toFixed(2)}`}
              </span>
            </div>
            {rr !== null && (
              <span className={'lt-rr-tag ' + rrClass}>{rrLabel}</span>
            )}
          </div>
        </div>
      </div>

      <div className="lt-sect">
        <span className="lt-sect-l">Result</span>
        <div className="lt-metrics">
          <div className={'lt-mt' + (m.pnl === null ? '' : m.win ? ' lt-good' : ' lt-bad')}>
            <span className="lt-mt-l">P&amp;L</span>
            <span className="lt-mt-v">{m.pnl === null ? '—' : (m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}</span>
          </div>
          <div className={'lt-mt' + (m.r === null ? '' : m.r >= 0 ? ' lt-good' : ' lt-bad')}>
            <span className="lt-mt-l">R multiple</span>
            <span className="lt-mt-v">{m.r === null ? '—' : (m.r >= 0 ? '+' : '') + m.r.toFixed(2) + 'R'}</span>
          </div>
          <div className="lt-mt">
            <span className="lt-mt-l">Outcome</span>
            <span className="lt-mt-v">{m.win === null ? '—' : m.win ? 'Win' : 'Loss'}</span>
          </div>
        </div>
      </div>

      <PriceLadder t={t} m={m} />
    </div>
  )
}

/* ─── Step 3: Reflection ─── */
function Step3({ t, set }) {
  const toggleEmotion = k => {
    const has = t.emotions.includes(k)
    set({ emotions: has ? t.emotions.filter(e => e !== k) : [...t.emotions, k] })
  }
  const toggleRule = k => set({ rules: { ...t.rules, [k]: !t.rules[k] } })
  const score = Object.values(t.rules).filter(Boolean).length

  return (
    <div className="lt-step">
      <CoachLine
        text="How did this one feel?"
        sub="The chart is half the trade. The other half is what was going on in your head."
      />

      <div className="lt-mind-grid">
        <LtField label="Felt sharp" hint="green flags" full>
          <div className="lt-chips">
            {EMOTIONS.filter(e => e.good).map(e => (
              <LtChip key={e.k} active={t.emotions.includes(e.k)} tone="good" onClick={() => toggleEmotion(e.k)}>
                {e.k}
              </LtChip>
            ))}
          </div>
        </LtField>
        <LtField label="Got in my way" hint="red flags" full>
          <div className="lt-chips">
            {EMOTIONS.filter(e => !e.good).map(e => (
              <LtChip key={e.k} active={t.emotions.includes(e.k)} tone="bad" onClick={() => toggleEmotion(e.k)}>
                {e.k}
              </LtChip>
            ))}
          </div>
        </LtField>
      </div>

      <LtField label="Rules I followed" hint={`${score}/${RULES.length}`} full>
        <div className="lt-rules">
          {RULES.map(r => (
            <label key={r.k} className={'lt-rule' + (t.rules[r.k] ? ' lt-rule-on' : '')}>
              <input type="checkbox" checked={!!t.rules[r.k]} onChange={() => toggleRule(r.k)} />
              <span className="lt-rule-box">
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path d="M1 5 L4 8 L9 2" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              <span>{r.label}</span>
            </label>
          ))}
        </div>
      </LtField>

      <LtField label="Your note on this trade" hint="optional" full>
        <textarea
          className="lt-ta"
          rows="3"
          value={t.wellNote}
          onChange={e => set({ wellNote: e.target.value })}
          placeholder="Why did you take this trade? Did you follow your plan?"
        />
      </LtField>

      <LtField label="What I'd do differently" hint="optional" full>
        <textarea
          className="lt-ta"
          rows="2"
          value={t.diffNote}
          onChange={e => set({ diffNote: e.target.value })}
          placeholder="e.g. exited too early, should have waited for the target"
        />
      </LtField>
    </div>
  )
}

/* ─── Success ─── */
function Success({ t, m, onLogAnother, onClose }) {
  return (
    <div className="lt-success">
      <div className="lt-success-tick">
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 L9 17 L4 12"/>
        </svg>
      </div>
      <h3>Logged. Nice work.</h3>
      <p className="lt-success-sub">
        {m.win
          ? "Add this one to the playbook — you'll want to remember how it set up."
          : "A loss honored is a tuition payment. Re-read your reflection tomorrow morning."}
      </p>

      <div className="lt-trade-card">
        <div className="lt-tc-row">
          <span className="lt-tc-date">{t.date}</span>
          <span className="lt-tc-ins">{t.instrument || '—'}</span>
          <span className={'lt-tc-badge lt-tc-' + t.direction.toLowerCase()}>{t.direction}</span>
        </div>
        <div className="lt-tc-row lt-tc-prices">
          <span><em>Entry</em> {currSym(t.currency)}{t.entry || '—'}</span>
          <span className="lt-tc-arrow">→</span>
          <span><em>Exit</em> {currSym(t.currency)}{t.exit || '—'}</span>
          <span className="lt-tc-qty">× {t.qty || '—'}</span>
        </div>
        <div className="lt-tc-row lt-tc-foot">
          <span className={'lt-tc-pnl' + (m.win ? ' lt-good' : ' lt-bad')}>
            {m.pnl === null ? '—' : (m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}
          </span>
          <span className="lt-tc-r">{m.r === null ? '' : (m.r >= 0 ? '+' : '') + m.r.toFixed(2) + 'R'}</span>
          <span className={'lt-tc-out ' + (m.win ? 'lt-tc-win' : 'lt-tc-loss')}>
            {m.win === null ? '' : m.win ? 'Win' : 'Loss'}
          </span>
        </div>
        {(t.setupTag || t.emotions.length > 0) && (
          <div className="lt-tc-tags">
            {t.setupTag && <span className="lt-tc-tag">{t.setupTag}</span>}
            {t.emotions.slice(0, 3).map(e => <span key={e} className="lt-tc-tag lt-tc-tag-em">{e}</span>)}
          </div>
        )}
      </div>

      <div className="lt-success-actions">
        <button className="lt-btn-ghost" type="button" onClick={onLogAnother}>＋ Log another</button>
        {onClose && (
          <button className="lt-btn-go" type="button" onClick={onClose}>Done →</button>
        )}
      </div>
    </div>
  )
}

/* ─── Logo SVG ─── */

/* ─── Main component ─── */
const TITLES = ['Setup', 'Execution', 'Reflection']

export default function TradeLogger({ onClose }) {
  useEffect(() => { injectLtCss() }, [])

  const { activeJournal } = useJournal()
  const today = new Date().toISOString().slice(0, 10)

  const [step, setStep] = useState(0)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [t, setT] = useState({
    date: today,
    instrument: '',
    direction: 'Long',
    setupTag: '',
    confidence: 3,
    currency: 'INR', usdRate: '85', feeCurrency: 'INR',
    entry: '',
    exit: '',
    qty: '',
    fees: '',
    entryTime: '',
    exitTime: '',
    stop: '',
    target: '',
    emotions: [],
    rules: { confirmed: false, sized: false, honoredStop: false, tookTarget: false, noRevenge: false },
    wellNote: '',
    diffNote: '',
  })
  const set = useCallback(patch => setT(prev => ({ ...prev, ...patch })), [])

  const m = useMemo(() => computeMetrics(t), [
    t.entry, t.exit, t.qty, t.direction, t.stop, t.fees, t.feeCurrency, t.currency, t.usdRate
  ])

  const canAdvance = useMemo(() => {
    if (step === 0) return !!t.instrument && !!t.direction
    if (step === 1) return !!(t.entry && t.exit && t.qty)
    return true
  }, [step, t.instrument, t.direction, t.entry, t.exit, t.qty])

  const saveTrade = async () => {
    setLoading(true)
    setError(null)
    try {
      // Build violation list from unchecked rules
      const violated = RULES.filter(r => !t.rules[r.k]).map(r => r.label)
      const ruleViolation = violated.length === RULES.length ? 'Multiple violations' :
                           violated.length > 0 ? violated.join('; ') : ''

      // Primary emotion: first good, then first bad, then empty
      const goodEm = t.emotions.find(e => EMOTIONS.find(em => em.k === e && em.good))
      const anyEm  = t.emotions[0]
      const emotion = goodEm || anyEm || ''

      // Notes: combine well/diff
      const notes = [
        t.wellNote && `What went well: ${t.wellNote}`,
        t.diffNote && `What I'd do differently: ${t.diffNote}`,
      ].filter(Boolean).join('\n\n')

      await api.post('/trades', {
        date:         t.date,
        instrument:   t.instrument,
        trade_type:   'Intraday',
        direction:    t.direction,
        entry_price:  toINR(t.entry, t.currency, t.usdRate),
        exit_price:   toINR(t.exit, t.currency, t.usdRate),
        stop_loss:    t.stop ? toINR(t.stop, t.currency, t.usdRate) : null,
        quantity:     parseFloat(t.qty),
        fees:         (() => {
          const raw = parseFloat(t.fees) || 0
          if (t.feeCurrency === 'USD' && t.currency === 'INR') return raw * (parseFloat(t.usdRate) || USD_INR)
          if (t.feeCurrency === 'INR' && t.currency === 'USD') return raw / (parseFloat(t.usdRate) || USD_INR)
          return raw
        })(),
        strategy:     t.setupTag || '',
        emotion:      emotion,
        rule_violation: ruleViolation,
        notes:        notes,
        journal_id:   activeJournal?.id ?? null,
      })
      setSaved(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save trade. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const next = () => {
    if (step < 2) setStep(step + 1)
    else saveTrade()
  }
  const back = () => { if (step > 0) setStep(step - 1) }

  const reset = () => {
    setSaved(false)
    setStep(0)
    setError(null)
    setT(prev => ({
      ...prev,
      instrument: '', setupTag: '', entry: '', exit: '', qty: '',
      stop: '', target: '', entryTime: '', exitTime: '',
      emotions: [], wellNote: '', diffNote: '',
      rules: { confirmed: false, sized: false, honoredStop: false, tookTarget: false, noRevenge: false },
      confidence: 3,
      // currency is intentionally preserved between trades
    }))
  }

  const inner = (
    <div className="lt-win">
      {/* Header */}
      <div className="lt-hd">
        <div className="lt-hd-l">
          <LogoMark size={22} />
          <span className="lt-wordmark">
            <span>Graph</span><span className="lt-wm2">Nova</span>
          </span>
          <span className="lt-sep" />
          <span className="lt-title">Log a trade</span>
          {!saved && (
            <span className="lt-step-label">Step {step + 1} of 3 · {TITLES[step]}</span>
          )}
          {saved && <span className="lt-step-label">Saved</span>}
        </div>
        <div className="lt-hd-r">
          {onClose && (
            <button className="lt-win-btn" type="button" onClick={onClose} aria-label="Close">
              <svg width="10" height="10" viewBox="0 0 10 10">
                <line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" strokeWidth="1.5"/>
                <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      {!saved && (
        <div className="lt-prog">
          {TITLES.map((title, i) => (
            <div
              key={i}
              className={'lt-pseg' + (i < step ? ' lt-done' : i === step ? ' lt-now' : '')}
              onClick={() => i < step && setStep(i)}
            >
              <span className="lt-pdot">{i < step ? '✓' : i + 1}</span>
              <span className="lt-pl">{title}</span>
            </div>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="lt-body">
        {saved ? (
          <Success t={t} m={m} onLogAnother={reset} onClose={onClose} />
        ) : (
          <>
            {step === 0 && <Step1 t={t} set={set} />}
            {step === 1 && <Step2 t={t} set={set} />}
            {step === 2 && <Step3 t={t} set={set} />}
          </>
        )}
        {error && (
          <div style={{ padding: '0 24px 16px' }}>
            <div className="lt-err">{error}</div>
          </div>
        )}
      </div>

      {/* Footer */}
      {!saved && (
        <div className="lt-ft">
          <div className="lt-ft-l">
            <button className="lt-lk" type="button">Save draft</button>
            {step === 1 && m.pnl !== null && (
              <span className={'lt-ft-pnl ' + (m.win ? 'lt-good' : 'lt-bad')}>
                Live P&amp;L · <b>{(m.pnl >= 0 ? '+' : '') + fmtAmt(m.pnl, t.currency)}</b>
                {m.r !== null && <em> · {(m.r >= 0 ? '+' : '') + m.r.toFixed(2)}R</em>}
              </span>
            )}
          </div>
          <div className="lt-ft-r">
            {step > 0 && (
              <button className="lt-btn-ghost" type="button" onClick={back}>← Back</button>
            )}
            <button
              className="lt-btn-primary"
              type="button"
              disabled={!canAdvance || loading}
              onClick={next}
            >
              {loading ? 'Saving…' : step === 2 ? 'Save trade' : 'Next →'}
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // Standalone page mode (no onClose prop)
  if (!onClose) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 16px' }}>
        {inner}
      </div>
    )
  }

  return inner
}
