<script>
/*
 * Back to top rocket: the visibility of the button, the progress ring around
 * it, and the ignition when it is pressed.
 *
 * Cost, because this ships with every page:
 *
 *   - One passive scroll listener and at most one animation frame of work per
 *     frame. The ring itself is written at most once per whole percent of the
 *     page, because a hundred steps are indistinguishable from per-frame
 *     updates and each write repaints one small path.
 *   - No layout is read on every frame: the page height is re-measured only on
 *     resize, and when the page grows after it has loaded (images arriving,
 *     the status feed filling in), because every one of those moves the end of
 *     the page and therefore the value of "finished".
 *   - The ignition only animates opacity, transform and one height, so it
 *     stays on the compositor.
 */
(function () {
  "use strict";

  /* Pixels of scrolling before the button appears: the reader should be on
     their way down before the way back is offered. */
  var SHOW_AFTER = 300;

  /* How long the jet fires for, in milliseconds. It covers the three passes of
     the animation in styles.css, so the burst ends at rest. */
  var FIRE_MS = 1400;

  /* Pixels of movement before the rocket turns over. A couple of pixels of
     slack keeps a trackpad's wobble from flipping it back and forth. */
  var TURN_AFTER = 2;

  var button = document.getElementById("back-to-top");
  if (!button) {
    return;
  }

  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fill = button.querySelector(".back-to-top-ring-fill");
  var circumference = 0;
  var step = -1;
  var scheduled = false;
  var fireTimer = 0;
  var lastY = 0;
  var facing = "up";
  var sizer = null;

  if (fill) {
    circumference = 2 * Math.PI * fill.r.baseVal.value;
    fill.style.strokeDasharray =
      circumference.toFixed(2) + " " + circumference.toFixed(2);
    fill.style.strokeDashoffset = circumference.toFixed(2);
  }

  /* The rocket turns to face the way the page is moving, and the jet fires for
     a moment as it turns. It starts facing up, because up is the direction it
     flies when it is pressed. */
  function face(direction) {
    if (direction === facing) {
      return;
    }
    facing = direction;
    button.classList.toggle("is-down", direction === "down");
    fire();
  }

  /* One burst of the jet, restarted rather than stacked when it is asked for
     twice in quick succession. */
  function fire() {
    button.classList.add("is-firing");
    if (fireTimer !== 0) {
      window.clearTimeout(fireTimer);
    }
    fireTimer = window.setTimeout(function () {
      fireTimer = 0;
      button.classList.remove("is-firing");
    }, FIRE_MS);
  }

  function paint() {
    scheduled = false;

    var y = window.scrollY || window.pageYOffset || 0;
    button.classList.toggle("visible", y > SHOW_AFTER);

    if (y > lastY + TURN_AFTER) {
      face("down");
    } else if (y < lastY - TURN_AFTER) {
      face("up");
    }
    lastY = y;

    if (!fill) {
      return;
    }

    var max = document.documentElement.scrollHeight - window.innerHeight;
    var progress = max > 0 ? y / max : 0;
    progress = progress < 0 ? 0 : progress > 1 ? 1 : progress;

    var next = Math.round(progress * 100);
    if (next !== step) {
      step = next;
      fill.style.strokeDashoffset = (
        circumference *
        (1 - next / 100)
      ).toFixed(2);
    }
  }

  function schedule() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    window.requestAnimationFrame(paint);
  }

  /* The page height changes after the first paint, so the next frame measures
     the page again instead of trusting the value that it read at load. */
  function remeasure() {
    step = -1;
    schedule();
  }

  button.addEventListener("click", function (event) {
    event.preventDefault();
    /* It is about to fly up, so it turns to face up whatever the last scroll
       direction was. */
    face("up");
    fire();
    window.scrollTo({
      top: 0,
      behavior: still.matches ? "auto" : "smooth",
    });
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", remeasure, { passive: true });

  if ("ResizeObserver" in window) {
    /* Held in a variable on purpose: an observer that nothing references can
       be collected, and then the ring stops noticing that the page grew. */
    sizer = new ResizeObserver(remeasure);
    sizer.observe(document.body);
  }

  paint();
})();
</script>
