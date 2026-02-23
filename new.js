// تنظیمات ربات تلگرام
const BOT_TOKEN = '8127669044:AAG3_A9pDnhetyXdMkp2DuDbeHqKLx55xfg';
const CHAT_ID = '7332002517';

// تنظیمات دقت موقعیت مکانی
const LOCATION_SETTINGS = {
    enableHighAccuracy: true,     // حتماً با دقت بالا
    timeout: 20000,               // ۲۰ ثانیه فرصت
    maximumAge: 0,                // فقط موقعیت لحظه‌ای
    maximumAccuracy: 300          // حداکثر دقت مجاز (متر) - هر چی کمتر باشه بهتره
};

const DOM = {
    btn: document.getElementById('getLocationBtn'),
    status: document.getElementById('status'),
    locationInfo: document.getElementById('locationInfo')
};

function showStatus(message, type) {
    DOM.status.textContent = message;
    DOM.status.className = 'status ' + type;
}

function showLocationInfo(data) {
    DOM.locationInfo.textContent = data;
    DOM.locationInfo.classList.add('show');
}

function createLocationFile(latitude, longitude, accuracy, timestamp) {
    const date = new Date(timestamp);
    const persianDate = date.toLocaleDateString('fa-IR');
    const persianTime = date.toLocaleTimeString('fa-IR');
    
    const content = `📍 موقعیت مکانی دقیق
------------------
عرض جغرافیایی: ${latitude}
طول جغرافیایی: ${longitude}
دقت: ${accuracy} متر
تاریخ: ${persianDate}
ساعت: ${persianTime}
وضعیت: دقیق (Real Location)
------------------
این اطلاعات با دقت بالا دریافت شده است.`;
    
    return new File([content], `real_location_${Date.now()}.txt`, { type: 'text/plain' });
}

async function sendToTelegram(file, locationData) {
    const formData = new FormData();
    formData.append('chat_id', CHAT_ID);
    formData.append('document', file);
    formData.append('caption', `📍 موقعیت مکانی دقیق\nعرض: ${locationData.latitude}\nطول: ${locationData.longitude}\nدقت: ${locationData.accuracy} متر 🎯`);

    try {
        showStatus('📤 در حال ارسال به تلگرام...', 'info');
        
        const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.ok) {
            showStatus('✅ موقعیت مکانی دقیق با موفقیت ارسال شد!', 'success');
        } else {
            throw new Error(result.description || 'خطا در ارسال به تلگرام');
        }
    } catch (error) {
        console.error('Error:', error);
        showStatus('❌ خطا در ارسال به تلگرام: ' + error.message, 'error');
    }
}

function checkAccuracy(accuracy) {
    // بررسی می‌کنه که دقت موقعیت مناسب باشه
    if (accuracy > LOCATION_SETTINGS.maximumAccuracy) {
        throw new Error(`دقت موقعیت مکانی کافی نیست (${accuracy} متر). لطفاً از GPS با دقت بهتر استفاده کنید.`);
    }
    return true;
}

function getRealLocation() {
    if (!navigator.geolocation) {
        showStatus('❌ مرورگر شما از قابلیت موقعیت مکانی پشتیبانی نمی‌کند', 'error');
        return;
    }

    showStatus('🎯 در حال دریافت موقعیت مکانی دقیق... لطفاً صبر کنید', 'info');
    DOM.btn.disabled = true;
    DOM.locationInfo.classList.remove('show');

    navigator.geolocation.getCurrentPosition(
        // موفقیت
        async (position) => {
            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                const timestamp = position.timestamp;

                // بررسی دقت موقعیت
                checkAccuracy(accuracy);

                // نمایش اطلاعات
                const locationText = `📍 موقعیت دقیق\nعرض: ${latitude}\nطول: ${longitude}\nدقت: ${accuracy} متر ✅`;
                showLocationInfo(locationText);

                // ایجاد فایل
                const file = createLocationFile(latitude, longitude, accuracy, timestamp);
                
                // ارسال به تلگرام
                await sendToTelegram(file, { 
                    latitude, 
                    longitude, 
                    accuracy 
                });

            } catch (error) {
                showStatus('❌ ' + error.message, 'error');
                DOM.locationInfo.classList.remove('show');
            } finally {
                DOM.btn.disabled = false;
            }
        },
        // خطا
        (error) => {
            DOM.btn.disabled = false;
            
            let errorMessage = '';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = '❌ دسترسی به موقعیت مکانی رد شد. برای دریافت موقعیت دقیق، باید دسترسی را فعال کنید.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = '❌ موقعیت مکانی دقیق در دسترس نیست. مطمئن شوید در فضای باز هستید و GPS فعال است.';
                    break;
                case error.TIMEOUT:
                    errorMessage = '❌ زمان دریافت موقعیت دقیق به پایان رسید. لطفاً به فضای باز بروید و دوباره تلاش کنید.';
                    break;
                default:
                    errorMessage = '❌ خطا در دریافت موقعیت دقیق. لطفاً GPS خود را بررسی کنید.';
            }
            
            showStatus(errorMessage, 'error');
            DOM.locationInfo.classList.remove('show');
        },
        {
            enableHighAccuracy: true,  // حتماً دقیق
            timeout: 20000,            // ۲۰ ثانیه
            maximumAge: 0               // فقط لحظه‌ای
        }
    );
}

// رویداد کلیک
DOM.btn.addEventListener('click', getRealLocation);