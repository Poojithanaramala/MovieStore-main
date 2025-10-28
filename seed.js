const mongoose = require('mongoose');
const path = require('path');

if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
}

require('../server/db/mongoose');

const Movie = require('../server/models/movie');
const Cinema = require('../server/models/cinema');
const Showtime = require('../server/models/showtime');
const User = require('../server/models/user');

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seed...\n');

    // Check if data already exists
    const movieCount = await Movie.countDocuments();
    const cinemaCount = await Cinema.countDocuments();
    
    if (movieCount > 0 || cinemaCount > 0) {
      console.log('⚠️  Database already has data. Clear it first? (y/n)');
      console.log(`   Movies: ${movieCount}, Cinemas: ${cinemaCount}`);
      console.log('\n   To clear: await Movie.deleteMany({}); await Cinema.deleteMany({}); etc.\n');
    }

    // Create admin user if doesn't exist
    let adminUser = await User.findOne({ role: 'superadmin' });
    if (!adminUser) {
      adminUser = new User({
        name: 'Super Admin',
        username: 'admin',
        email: 'admin@cinema.com',
        password: 'admin123',
        role: 'superadmin',
        phone: '9876543210',
      });
      await adminUser.save();
      console.log('✅ Created superadmin user');
      console.log('   Username: admin');
      console.log('   Password: admin123\n');
    }

    // Create sample movies
    const movies = await Movie.create([
      {
        title: 'the avengers',
        language: 'english',
        genre: 'action',
        director: 'joss whedon',
        cast: 'robert downey jr, chris evans, scarlett johansson',
        description: 'earth\'s mightiest heroes must come together to stop loki',
        duration: 143,
        releaseDate: new Date('2024-01-01'),
        endDate: new Date('2025-12-31'),
      },
      {
        title: 'inception',
        language: 'english',
        genre: 'sci-fi',
        director: 'christopher nolan',
        cast: 'leonardo dicaprio, joseph gordon-levitt, ellen page',
        description: 'a thief who steals corporate secrets through dream-sharing technology',
        duration: 148,
        releaseDate: new Date('2024-01-01'),
        endDate: new Date('2025-12-31'),
      },
      {
        title: 'the dark knight',
        language: 'english',
        genre: 'action',
        director: 'christopher nolan',
        cast: 'christian bale, heath ledger, aaron eckhart',
        description: 'batman faces the joker, a criminal mastermind',
        duration: 152,
        releaseDate: new Date('2024-01-01'),
        endDate: new Date('2025-12-31'),
      },
    ]);
    console.log(`✅ Created ${movies.length} movies`);

    // Create sample cinemas with seat structure
    const generateSeats = (rows, seatsPerRow) => {
      const seats = [];
      for (let i = 0; i < rows; i++) {
        for (let j = 1; j <= seatsPerRow; j++) {
          seats.push({
            row: String.fromCharCode(65 + i), // A, B, C, etc.
            number: j,
            available: true,
          });
        }
      }
      return seats;
    };

    const cinemas = await Cinema.create([
      {
        name: 'PVR Cinemas',
        ticketPrice: 250,
        city: 'mumbai',
        seats: generateSeats(10, 10), // 10 rows, 10 seats each
        seatsAvailable: 100,
      },
      {
        name: 'INOX Multiplex',
        ticketPrice: 300,
        city: 'mumbai',
        seats: generateSeats(8, 12), // 8 rows, 12 seats each
        seatsAvailable: 96,
      },
      {
        name: 'Cinepolis',
        ticketPrice: 280,
        city: 'delhi',
        seats: generateSeats(10, 10),
        seatsAvailable: 100,
      },
    ]);
    console.log(`✅ Created ${cinemas.length} cinemas`);

    // Create showtimes for each movie-cinema combination
    const showtimes = [];
    const times = ['10:00', '13:00', '16:00', '19:00', '22:00'];
    
    for (const movie of movies) {
      for (const cinema of cinemas) {
        for (const time of times.slice(0, 3)) { // 3 shows per movie per cinema
          showtimes.push({
            startAt: time,
            startDate: new Date(),
            endDate: new Date('2025-12-31'),
            movieId: movie._id,
            cinemaId: cinema._id,
          });
        }
      }
    }

    await Showtime.insertMany(showtimes);
    console.log(`✅ Created ${showtimes.length} showtimes\n`);

    console.log('🎉 Database seeded successfully!\n');
    console.log('📊 Summary:');
    console.log(`   - Users: ${await User.countDocuments()}`);
    console.log(`   - Movies: ${await Movie.countDocuments()}`);
    console.log(`   - Cinemas: ${await Cinema.countDocuments()}`);
    console.log(`   - Showtimes: ${await Showtime.countDocuments()}`);
    console.log(`   - Reservations: ${await require('../server/models/reservation').countDocuments()}\n`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

// Wait for mongoose connection before seeding
mongoose.connection.once('open', () => {
  seedDatabase();
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
  process.exit(1);
});