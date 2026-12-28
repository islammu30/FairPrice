// Wires the profile page together.
(function () {
  new FP.ProfilePage(new FP.LocalProfileRepository(), new FP.PhotoProcessor());
})();
