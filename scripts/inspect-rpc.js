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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing credentials.');
  process.exit(1);
}

const fetchSchema = async () => {
  try {
    const res = await fetch(`${url}/rest/v1/`, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });
    const schema = await res.json();
    console.log('Available paths:');
    const paths = Object.keys(schema.paths || {});
    const rpcPaths = paths.filter(p => p.includes('/rpc/'));
    console.log(rpcPaths);
  } catch (err) {
    console.error('Error fetching schema:', err);
  }
};

fetchSchema();
