require('dotenv').config();
const mongoose = require('mongoose');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

// Variable globale pour retenir la dernière mesure reçue
let derniereValeurLue = 0;

// ========================================================
// 1. CONNEXION À MONGO DB ATLAS (Activité Pratique - Q5)
// ========================================================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Connecté avec succès à MongoDB Atlas !"))
  .catch(err => console.error("❌ Erreur de connexion à MongoDB :", err));

// ========================================================
// 2. SCHÉMA & MODÈLE MONGOOSE (Activité Pratique - Q8)
// ========================================================
const sensorSchema = new mongoose.Schema({
  nomCapteur: { type: String, default: "LDR_Luminosite" },
  valeur: { type: Number, required: true },
  dateMesure: { type: Date, default: Date.now } // Ajoute automatiquement la date et l'heure
});

// Le modèle créera automatiquement une collection nommée "sensor_data"
const SensorData = mongoose.model('SensorData', sensorSchema, 'sensor_data');

// ========================================================
// 3. LECTURE DE L'ARDUINO VIA PORT SÉRIE (Activité Pratique - Q6)
// ========================================================
const port = new SerialPort({
  path: process.env.PORT_SERIE,
  baudRate: 9600 // Doit être identique à Serial.begin(9600) dans ton code Arduino
});

// Parser pour lire le flux de l'Arduino ligne par ligne
const parser = port.pipe(new ReadlineParser({ delimiter: '\r\n' }));

parser.on('data', (ligneData) => {
  console.log("👉 Reçu de l'Arduino :", ligneData);

  // Extraction du premier nombre trouvé dans la ligne de texte
  const extraction = ligneData.match(/\d+/);
  if (extraction) {
    derniereValeurLue = parseInt(extraction[0]);
  }
});

// ========================================================
// 4. ENREGISTREMENT AUTOMATIQUE TOUTES LES 3 MIN (Activité Pratique - Q7)
// ========================================================
async function enregistrerDonneesEnBase() {
  try {
    const nouvelleMesure = new SensorData({
      valeur: derniereValeurLue
    });

    await nouvelleMesure.save();
    console.log(`💾 [MongoDB] Donnée enregistrée avec succès ! Valeur : ${derniereValeurLue} à ${new Date().toLocaleTimeString()}`);
  } catch (error) {
    console.error("❌ Erreur lors de l'enregistrement de la donnée :", error);
  }
}

// Configuration de la minuterie : 3 minutes = 180 000 millisecondes
const TROIS_MINUTES = 3 * 60 * 1000;
setInterval(enregistrerDonneesEnBase, TROIS_MINUTES);

// Effectue également un premier enregistrement rapide 5 secondes après le démarrage
setTimeout(enregistrerDonneesEnBase, 5000);

console.log("🚀 Serveur IoT Backend démarré et à l'écoute...");
