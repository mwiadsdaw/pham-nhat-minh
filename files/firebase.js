import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {getAuth} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {getStorage} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
// Cấu hình web của Firebase KHÔNG phải bí mật; bảo mật nằm ở Rules + Authentication.
// Nên tạo project Firebase MỚI cho LEVEL UP và thay config bên dưới (xem hướng dẫn).
const cfg={apiKey:"AIzaSyB100rlybpLzv5ax2otgGPzDJc1l5pASyo",authDomain:"minh-s-website.firebaseapp.com",projectId:"minh-s-website",storageBucket:"minh-s-website.appspot.com",messagingSenderId:"453574408938",appId:"1:453574408938:web:f5b017647a17deacfc3593"};
const app=initializeApp(cfg);
export const auth=getAuth(app);
export const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
export const storage=getStorage(app);
