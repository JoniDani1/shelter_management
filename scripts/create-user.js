// Creates an email/password account for the operator page (fallback to Google sign-in).
// Optionally assigns a shelter right away. Passwords are never stored in the repo.
//   GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json \
//     node scripts/create-user.js <email> <password> [shelterId]
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const [email, password, shelterId] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: node scripts/create-user.js <email> <password> [shelterId]');
  process.exit(1);
}

const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'gen-lang-client-0099418772';
initializeApp({ credential: applicationDefault(), projectId });

async function main() {
  let user;
  try {
    user = await getAuth().getUserByEmail(email);
    await getAuth().updateUser(user.uid, { password, emailVerified: true });
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
    user = await getAuth().createUser({ email, password, emailVerified: true });
  }
  if (shelterId) {
    await getFirestore().collection('members').doc(user.uid).set({
      email, name: email, role: 'operator', shelterIds: [shelterId], updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }
  console.log(`Account ${email} ready (uid ${user.uid})${shelterId ? `, shelter ${shelterId}` : ''}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
