const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load env
try {
  const envPath = path.resolve(__dirname, '../.env.local');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, '');
    });
  }
} catch (e) {}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing credentials.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runSeed() {
  try {
    // 1. Create Admin Users in Auth
    const admins = [
      { email: 'markusvarga@gmail.com', password: 'quiz1234', username: 'markus' },
      { email: 'agnes.brunner@becoool.hu', password: 'quiz1234', username: 'agnes' }
    ];

    console.log('1. Creating/Updating Admin accounts in Auth...');
    for (const admin of admins) {
      const { data: listUsers, error: listError } = await supabase.auth.admin.listUsers();
      if (listError) {
        console.error('Error listing users:', listError);
        continue;
      }
      
      const existingUser = listUsers.users.find(u => u.email === admin.email);
      let userId;

      if (!existingUser) {
        console.log(`Creating auth user: ${admin.email}`);
        const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
          email: admin.email,
          password: admin.password,
          email_confirm: true,
          user_metadata: { username: admin.username }
        });

        if (createError) {
          console.error(`Failed to create ${admin.email}:`, createError);
          continue;
        }
        userId = newUser.user.id;
      } else {
        console.log(`Auth user already exists: ${admin.email}. Updating password...`);
        userId = existingUser.id;
        
        await supabase.auth.admin.updateUserById(userId, {
          password: admin.password
        });
      }

      // Explicitly trigger profile creation check
      console.log(`Ensuring public.mq_profiles is configured for: ${admin.email} (ID: ${userId})`);
      const { data: profileCheck } = await supabase
        .from('mq_profiles')
        .select('id')
        .eq('id', userId)
        .single();
      
      if (!profileCheck) {
        await supabase.from('mq_profiles').insert({
          id: userId,
          username: admin.username,
          is_admin: true
        });
      } else {
        await supabase
          .from('mq_profiles')
          .update({ is_admin: true })
          .eq('id', userId);
      }
    }
    console.log('Admin Auth creation completed.');

    // 2. Seed initial categories and questions
    console.log('2. Seeding categories and questions...');
    
    // Check if categories already exist
    const { data: existingCats } = await supabase.from('mq_categories').select('*');
    if (!existingCats || existingCats.length === 0) {
      const mockCats = [
        { name: { hu: "Sci-Fi", en: "Sci-Fi" } },
        { name: { hu: "Dráma", en: "Drama" } },
        { name: { hu: "Történelem", en: "History" } },
        { name: { hu: "Akció", en: "Action" } },
        { name: { hu: "Animáció", en: "Animation" } }
      ];

      const { data: insertedCats, error: catInsertError } = await supabase
        .from('mq_categories')
        .insert(mockCats)
        .select('*');

      if (catInsertError) {
        console.error('Failed to seed categories:', catInsertError);
      } else {
        console.log(`Seeded ${insertedCats.length} categories.`);
        
        const catMap = {};
        insertedCats.forEach(c => {
          catMap[c.name.en] = c.id;
        });

        const mockQuestions = [
          {
            category_id: catMap['Sci-Fi'],
            question_text: {
              hu: "Melyik filmben játszotta Keanu Reeves Neót?",
              en: "In which movie did Keanu Reeves play Neo?"
            },
            options: {
              hu: ["John Wick", "Féktelenül", "Mátrix", "Holtpont"],
              en: ["John Wick", "Speed", "The Matrix", "Point Break"]
            },
            correct_option_index: 2,
            difficulty: 'easy',
            points: 10
          },
          {
            category_id: catMap['Drama'],
            question_text: {
              hu: "Melyik rendező készítette a 'Csillagok között' (Interstellar) című filmet?",
              en: "Which director made the movie 'Interstellar'?"
            },
            options: {
              hu: ["Steven Spielberg", "Christopher Nolan", "Quentin Tarantino", "Ridley Scott"],
              en: ["Steven Spielberg", "Christopher Nolan", "Quentin Tarantino", "Ridley Scott"]
            },
            correct_option_index: 1,
            difficulty: 'medium',
            points: 20
          },
          {
            category_id: catMap['History'],
            question_text: {
              hu: "Melyik film nyerte a legjobb filmnek járó Oscart 2020-ban?",
              en: "Which movie won the Oscar for Best Picture in 2020?"
            },
            options: {
              hu: ["1917", "Joker", "Élősködők (Parasite)", "Volt egyszer egy... Hollywood"],
              en: ["1917", "Joker", "Parasite", "Once Upon a Time in Hollywood"]
            },
            correct_option_index: 2,
            difficulty: 'hard',
            points: 30
          },
          {
            category_id: catMap['Action'],
            question_text: {
              hu: "Ki játszotta a Jokert a 2008-as 'A sötét lovag' című filmben?",
              en: "Who played the Joker in the 2008 movie 'The Dark Knight'?"
            },
            options: {
              hu: ["Jack Nicholson", "Heath Ledger", "Joaquin Phoenix", "Jared Leto"],
              en: ["Jack Nicholson", "Heath Ledger", "Joaquin Phoenix", "Jared Leto"]
            },
            correct_option_index: 1,
            difficulty: 'easy',
            points: 10
          },
          {
            category_id: catMap['Animation'],
            question_text: {
              hu: "Mi a legelső egész estés animációs film, amit valaha bemutattak?",
              en: "What is the first feature-length animated movie ever released?"
            },
            options: {
              hu: ["Pinokkió", "Fantázia", "Hófehérke és a hét törpe", "Dumbo"],
              en: ["Pinocchio", "Fantasia", "Snow White and the Seven Dwarfs", "Dumbo"]
            },
            correct_option_index: 2,
            difficulty: 'hard',
            points: 30
          }
        ];

        const { data: insertedQuestions, error: qInsertError } = await supabase
          .from('mq_questions')
          .insert(mockQuestions)
          .select('*');

        if (qInsertError) {
          console.error('Failed to seed questions:', qInsertError);
        } else {
          console.log(`Seeded ${insertedQuestions.length} questions.`);
        }
      }
    } else {
      console.log('Categories and questions already exist.');
    }

    console.log('Database Seeding successfully completed!');
  } catch (err) {
    console.error('Unexpected error seeding database:', err);
    process.exit(1);
  }
}

runSeed();
