const app = require('./app');

const { startReservationCleanup } = require('./scripts/cronJobs');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReservationCleanup();
});
