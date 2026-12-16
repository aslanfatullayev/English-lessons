/* Original handouts written for this course: replaces h1/h2 of each lesson with the new author material (window.HNEW). */
(function(){var N=window.HNEW||{};(window.LESSONS||[]).forEach(function(l){var n=N[l.id];if(n){l.h1=n.h1;l.h2=n.h2;}});})();
