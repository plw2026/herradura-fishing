'use strict';
// One check per resume. A play event is intent. Only a moving clock confirms it.
window.KWMovieResume = function createResumeCheck({ position, active, probe, stalled }) {
  let sampleTimer, deadline, attempt;

  function cancel() {
    clearTimeout(sampleTimer);
    clearTimeout(deadline);
    attempt = null;
  }

  function progress() {
    if (!attempt) return;
    const now = position();
    if (Number.isFinite(now) && now > attempt.from + 0.25) cancel();
  }

  function begin() {
    if (attempt || !active()) return;
    const current = attempt = { from: position(), started: Date.now() };
    function waiting() {
      if (attempt !== current) return false;
      progress();
      if (!attempt) return false;
      // A suspended timer is not evidence of a stall.
      if (!active() || Date.now() - current.started > 15000) cancel();
      return !!attempt;
    }
    sampleTimer = setTimeout(() => {
      if (waiting()) probe(current.from);
    }, 4000);
    deadline = setTimeout(() => {
      if (!waiting()) return;
      cancel();
      stalled(current.from);
    }, 9500);
  }

  return Object.freeze({ begin, progress, cancel });
};
