import type { ReactNode } from 'react';
import { Pressable as NativePressable, Text as NativeText, TextInput as NativeTextInput } from 'react-native';
import { useLanguage } from './language';

const hindi: Record<string, string> = {
  'Log in': 'लॉग इन करें', 'Sign up': 'खाता बनाएँ', 'Create your account': 'अपना खाता बनाएँ',
  'Browse requests and offer what you can.': 'अनुरोध देखें और अपनी क्षमता के अनुसार मदद करें।',
  'Ask for help or offer support in Bhopal.': 'भोपाल में मदद माँगें या मदद करें।',
  'Full name': 'पूरा नाम', 'Email address': 'ईमेल पता', Password: 'पासवर्ड', 'Forgot password?': 'पासवर्ड भूल गए?',
  'Enter your full name': 'अपना पूरा नाम लिखें', 'Enter your password': 'अपना पासवर्ड लिखें', 'Create a password': 'पासवर्ड बनाएँ',
  'Show': 'दिखाएँ', 'Hide': 'छिपाएँ', 'Please wait…': 'कृपया प्रतीक्षा करें…',
  'Already have an account?': 'पहले से खाता है?', 'Don’t have an account?': 'खाता नहीं है?',
  'Back to log in': 'लॉग इन पर लौटें', 'Reset your password': 'पासवर्ड रीसेट करें', 'Set a new password': 'नया पासवर्ड बनाएँ',
  'Verify your email': 'अपना ईमेल सत्यापित करें', 'Verification code': 'सत्यापन कोड', 'New password': 'नया पासवर्ड',
  'Didn’t get a code?': 'कोड नहीं मिला?', 'Resend code': 'कोड फिर भेजें',
  'Blankets & warm clothes': 'कंबल और गर्म कपड़े', Food: 'भोजन', 'Animal care': 'पशुओं की देखभाल',
  'Your profile': 'आपकी प्रोफ़ाइल', 'Complete your profile': 'अपनी प्रोफ़ाइल पूरी करें', 'Tap the picture to upload a photo': 'फ़ोटो अपलोड करने के लिए तस्वीर पर टैप करें',
  City: 'शहर', 'Your activity': 'आपकी गतिविधि', 'Save profile': 'प्रोफ़ाइल सहेजें', 'Go to Home': 'होम पर जाएँ', 'Sign out': 'साइन आउट',
  'My Requests': 'मेरे अनुरोध', 'My Commitments': 'मेरी प्रतिबद्धताएँ', 'Coordinator review queue': 'समन्वयक समीक्षा सूची',
  'YOUR COMMUNITY': 'आपका समुदाय', Bhopal: 'भोपाल', 'Nearby requests': 'आसपास के अनुरोध',
  'Drag and zoom the map · tap a pin for details': 'नक्शा खिसकाएँ और ज़ूम करें · विवरण के लिए पिन टैप करें',
  'Refresh': 'ताज़ा करें', 'Refreshing…': 'ताज़ा हो रहा है…', 'Couldn’t load requests': 'अनुरोध लोड नहीं हुए',
  'Try again': 'फिर कोशिश करें', 'No requests nearby': 'आसपास कोई अनुरोध नहीं',
  'Know someone who needs help? Post a request to alert people nearby.': 'किसी को मदद चाहिए? आसपास के लोगों को बताने के लिए अनुरोध पोस्ट करें।',
  'Post & alert': 'पोस्ट करें और सूचित करें', 'Post a need': 'ज़रूरत पोस्ट करें',
  'Tell your community who needs help and what they need.': 'समुदाय को बताएँ कि किसे और किस चीज़ की मदद चाहिए।',
  'What’s needed': 'क्या चाहिए', Category: 'श्रेणी', People: 'लोग', Animals: 'पशु',
  'What is needed?': 'क्या चाहिए?', Quantity: 'मात्रा', 'Observation time': 'देखने का समय',
  'Where it’s needed': 'कहाँ चाहिए', Locality: 'इलाका', Landmark: 'पहचान की जगह',
  'Private address': 'निजी पता', 'Enter the exact address': 'सटीक पता लिखें', 'Approximate public pin': 'अनुमानित सार्वजनिक पिन',
  'Choose location on map': 'नक्शे पर जगह चुनें', 'Location selected · Change pin': 'जगह चुनी गई · पिन बदलें',
  'Choose a nearby public spot, away from the exact private address.': 'सटीक निजी पते से अलग, पास की सार्वजनिक जगह चुनें।',
  'Choose approximate location': 'अनुमानित जगह चुनें', 'Confirm location': 'जगह की पुष्टि करें', Cancel: 'रद्द करें',
  'Photo & consent': 'फ़ोटो और सहमति', 'No photo selected': 'कोई फ़ोटो नहीं चुनी', 'Choose photo': 'फ़ोटो चुनें', 'Take photo': 'फ़ोटो लें', Remove: 'हटाएँ',
  'Preview request': 'अनुरोध का पूर्वावलोकन', 'Review the public details before submitting.': 'भेजने से पहले सार्वजनिक विवरण जाँचें।',
  'No photo added': 'फ़ोटो नहीं जोड़ी गई', 'Private directions': 'निजी दिशा निर्देश', 'Not shown in the public post.': 'सार्वजनिक पोस्ट में नहीं दिखाया जाएगा।',
  'Animal requests appear publicly as soon as you submit.': 'पशुओं के अनुरोध भेजते ही सार्वजनिक हो जाते हैं।',
  'View posted request': 'पोस्ट किया अनुरोध देखें', Edit: 'संपादित करें', Submit: 'भेजें',
  'Request details': 'अनुरोध का विवरण', Location: 'जगह', History: 'इतिहास', 'Report a concern': 'चिंता दर्ज करें',
  'Flag for coordinator review': 'समन्वयक समीक्षा के लिए चिह्नित करें', 'Describe the concern': 'चिंता का विवरण लिखें',
  'Send for review': 'समीक्षा के लिए भेजें', Directions: 'दिशा निर्देश', Release: 'छोड़ें',
  'Record outcome': 'वितरण दर्ज करें', 'I can help': 'मैं मदद कर सकता हूँ',
  'Coordinator clarification': 'समन्वयक का स्पष्टीकरण', Question: 'सवाल', 'Your response': 'आपका जवाब', 'Send response': 'जवाब भेजें',
  'The coordinator can now review your answer.': 'समन्वयक अब आपका जवाब देख सकता है।',
  'Current commitments': 'मौजूदा प्रतिबद्धताएँ', 'NEXT STEP': 'अगला कदम', 'Record what you delivered after your visit.': 'मुलाक़ात के बाद दिया गया सामान दर्ज करें।',
  'No commitments yet': 'अभी कोई प्रतिबद्धता नहीं', 'View request and directions →': 'अनुरोध और दिशा निर्देश देखें →',
  'Open a Bhopal request and tap “I can help” to reserve a visit.': 'भोपाल का अनुरोध खोलें और मुलाक़ात तय करने के लिए “मैं मदद कर सकता हूँ” टैप करें।',
  'Delivery details': 'वितरण का विवरण', 'What was delivered': 'क्या दिया गया', 'Quantity delivered': 'दी गई मात्रा', 'Still needed': 'अभी चाहिए',
  'Delivery photo': 'वितरण की फ़ोटो', 'Optional photo of what was delivered': 'दिए गए सामान की वैकल्पिक फ़ोटो',
  'Fully delivered': 'पूरा सामान दे दिया गया', 'Open request': 'अनुरोध खोलें',
  'No requests yet': 'अभी कोई अनुरोध नहीं', 'Reply needed': 'जवाब देना है', 'Waiting for review': 'समीक्षा की प्रतीक्षा',
  Open: 'खुला', 'Under review': 'समीक्षा में', Claimed: 'मदद की ज़िम्मेदारी ली गई', Completed: 'पूरा हुआ',
  'Needs your decision': 'आपके निर्णय की ज़रूरत', 'Answer coordinator question →': 'समन्वयक के सवाल का जवाब दें →',
  'Review delivery →': 'वितरण की समीक्षा करें →', 'Coordinator workspace': 'समन्वयक का कार्यक्षेत्र',
  'Review queue': 'समीक्षा सूची', 'Awaiting review': 'समीक्षा की प्रतीक्षा', 'All caught up': 'सभी की समीक्षा हो गई',
  'Refresh queue': 'सूची ताज़ा करें', 'Review report →': 'रिपोर्ट की समीक्षा करें →', 'Ready to review': 'समीक्षा के लिए तैयार',
  'Flagged animal report': 'चिह्नित पशु रिपोर्ट', 'Waiting for reporter': 'रिपोर्ट करने वाले की प्रतीक्षा',
  'Coordinator review': 'समन्वयक समीक्षा', 'Review report': 'रिपोर्ट की समीक्षा', 'Reported need': 'बताई गई ज़रूरत',
  Observed: 'देखा गया', 'Permission and review': 'अनुमति और समीक्षा', 'Location and context': 'जगह और जानकारी',
  'Why this was flagged': 'इसे क्यों चिह्नित किया गया', Clarification: 'स्पष्टीकरण', 'Question sent': 'सवाल भेजा गया',
  'Reporter replied': 'रिपोर्ट करने वाले ने जवाब दिया', 'Waiting for the reporter to reply.': 'रिपोर्ट करने वाले के जवाब की प्रतीक्षा है।',
  'Approve & publish': 'मंज़ूर कर प्रकाशित करें', 'Ask for clarification': 'स्पष्टीकरण माँगें',
  'Withdraw or mark duplicate': 'वापस लें या डुप्लिकेट चिह्नित करें', 'Write a clear reason': 'स्पष्ट कारण लिखें',
  'Back': 'वापस', 'Loading': 'लोड हो रहा है', 'Loading review queue': 'समीक्षा सूची लोड हो रही है',
  'Profile': 'प्रोफ़ाइल', 'Refresh requests': 'अनुरोध ताज़ा करें', 'Choose profile photo': 'प्रोफ़ाइल फ़ोटो चुनें',
  'Bhopal requests map': 'भोपाल के अनुरोधों का नक्शा',
  'Answer the question with the details you know': 'जो जानकारी आपको है, उससे सवाल का जवाब दें',
  'Reason for coordinator review': 'समन्वयक समीक्षा का कारण',
  'Another member is helping with this request. It will become available again if they release it or their claim expires.': 'इस अनुरोध में एक अन्य सदस्य मदद कर रहा है। उनके छोड़ने या समय समाप्त होने पर यह फिर उपलब्ध होगा।',
  'Because permission is uncertain, this request will be held for review and won’t appear publicly yet.': 'अनुमति स्पष्ट नहीं है, इसलिए समीक्षा होने तक यह अनुरोध सार्वजनिक नहीं होगा।',
  'Check progress and confirm deliveries you reported.': 'अपने अनुरोधों की प्रगति देखें और वितरण की पुष्टि करें।',
  'Check the details before deciding what happens next.': 'अगला निर्णय लेने से पहले विवरण जाँचें।',
  'Enter your account email and we’ll send you a code to reset your password.': 'खाते का ईमेल लिखें। हम पासवर्ड रीसेट करने के लिए कोड भेजेंगे।',
  'Flag this animal report if its details need a coordinator to check. It will be hidden from the public list while reviewed.': 'यदि इस पशु रिपोर्ट की जाँच चाहिए तो इसे चिह्नित करें। समीक्षा के दौरान यह सार्वजनिक सूची में नहीं दिखेगी।',
  'I confirm I have permission to share this request with helpers.': 'मैं पुष्टि करता हूँ कि इस अनुरोध को सहायकों से साझा करने की अनुमति है।',
  'I have this person’s permission to share their request. Leave unchecked if permission is uncertain; the request will be held for review.': 'मुझे इस व्यक्ति का अनुरोध साझा करने की अनुमति है। अनुमति स्पष्ट नहीं है तो इसे खाली छोड़ें; अनुरोध समीक्षा में जाएगा।',
  'Log what you delivered and what’s still needed.': 'क्या दिया और क्या बाकी है, दर्ज करें।',
  'New reports that need review will appear here.': 'समीक्षा की ज़रूरत वाली नई रिपोर्ट यहाँ दिखेंगी।',
  'Only the locality, landmark and approximate pin appear on the public post.': 'सार्वजनिक पोस्ट में केवल इलाका, पहचान की जगह और अनुमानित पिन दिखेगा।',
  'Open a claimed request to record its outcome.': 'वितरण दर्ज करने के लिए अपना लिया हुआ अनुरोध खोलें।',
  'Optional. Avoid faces or identifying details. The photo appears with the request after publication.': 'वैकल्पिक। चेहरे और पहचान बताने वाली जानकारी से बचें। प्रकाशित होने पर फ़ोटो अनुरोध के साथ दिखेगी।',
  'Pan and zoom, then tap a public spot in Bhopal. Your exact address stays private.': 'नक्शा खिसकाएँ और ज़ूम करें, फिर भोपाल की सार्वजनिक जगह पर टैप करें। आपका सटीक पता निजी रहेगा।',
  'Photo could not load.': 'फ़ोटो लोड नहीं हुई।',
  'Photograph the items delivered. Ask permission before including anyone who can be recognized.': 'दिए गए सामान की फ़ोटो लें। पहचान में आने वाले किसी व्यक्ति को शामिल करने से पहले अनुमति लें।',
  'Requests you post for Bhopal will appear here.': 'भोपाल के लिए आपके पोस्ट किए अनुरोध यहाँ दिखेंगे।',
  'Review submitted reports from Bhopal.': 'भोपाल से भेजी गई रिपोर्टों की समीक्षा करें।',
  'Review what you’ll share before submitting.': 'भेजने से पहले साझा होने वाला विवरण जाँचें।',
  'Selected delivery photo': 'चुनी गई वितरण फ़ोटो', 'Selected request photo': 'चुनी गई अनुरोध फ़ोटो',
  'Show the items at handover. Include recognizable people only with their permission.': 'सामान सौंपते समय उसकी फ़ोटो लें। पहचान में आने वाले लोगों को केवल उनकी अनुमति से शामिल करें।',
  'Six-digit verification code': 'छह अंकों का सत्यापन कोड',
  'Submitting posts this request and alerts Bhopal members if it is approved for publication.': 'भेजने पर अनुरोध पोस्ट होगा और प्रकाशित होने पर भोपाल के सदस्यों को सूचना मिलेगी।',
  'Submitting sends the delivery to the reporter for confirmation.': 'भेजने पर वितरण की पुष्टि के लिए रिपोर्ट करने वाले को सूचना जाएगी।',
  'The reporter is reviewing the recorded delivery.': 'रिपोर्ट करने वाला दर्ज वितरण की समीक्षा कर रहा है।',
  'This request is complete. Its history remains available.': 'यह अनुरोध पूरा हो गया है। इसका इतिहास उपलब्ध रहेगा।',
  'Track the requests you’ve agreed to help with.': 'जिन अनुरोधों में आपने मदद का वादा किया है, उन्हें देखें।',
  'Your session has expired. Please log in again.': 'आपका सत्र समाप्त हो गया है। फिर से लॉग इन करें।',
  'Could not load your profile photo.': 'प्रोफ़ाइल फ़ोटो लोड नहीं हुई।', 'Could not load your profile.': 'प्रोफ़ाइल लोड नहीं हुई।',
  'Verify your email before logging in.': 'लॉग इन करने से पहले ईमेल सत्यापित करें।',
  'An account with this email already exists.': 'इस ईमेल से पहले ही खाता बना है।',
  'The code is incorrect. Check the email and try again.': 'कोड गलत है। ईमेल जाँचकर फिर कोशिश करें।',
  'That code has expired. Request a new one.': 'कोड समाप्त हो गया है। नया कोड माँगें।',
  'The email or password is incorrect.': 'ईमेल या पासवर्ड गलत है।',
  'Too many attempts. Please try again later.': 'बहुत बार कोशिश की गई। थोड़ी देर बाद फिर कोशिश करें।',
  'Something went wrong. Please try again.': 'कुछ गलत हो गया। फिर कोशिश करें।',
  'Enter your name.': 'अपना नाम लिखें।', 'Your profile is saved.': 'आपकी प्रोफ़ाइल सहेजी गई।',
  'Save your name before adding a photo.': 'फ़ोटो जोड़ने से पहले अपना नाम सहेजें।',
  'Your profile photo is saved.': 'आपकी प्रोफ़ाइल फ़ोटो सहेजी गई।',
  'Enter a valid email address.': 'मान्य ईमेल पता लिखें।', 'Enter your password.': 'अपना पासवर्ड लिखें।',
  'Enter your name (up to 80 characters).': 'अपना नाम लिखें (अधिकतम 80 अक्षर)।',
  'Use 12 or more characters with uppercase, lowercase, and a number.': 'कम से कम 12 अक्षर, बड़े और छोटे अंग्रेज़ी अक्षर तथा एक संख्या इस्तेमाल करें।',
  'This account needs another sign-in step. Please contact the team.': 'इस खाते के लिए एक और लॉग इन चरण चाहिए। टीम से संपर्क करें।',
  'Could not load requests.': 'अनुरोध लोड नहीं हुए।', 'Could not load your requests.': 'आपके अनुरोध लोड नहीं हुए।',
  'Could not load commitments.': 'प्रतिबद्धताएँ लोड नहीं हुईं।', 'Could not load request.': 'अनुरोध लोड नहीं हुआ।',
  'Could not update request.': 'अनुरोध अपडेट नहीं हुआ।', 'Could not send your response.': 'आपका जवाब नहीं भेजा जा सका।',
  'Could not flag this report.': 'यह रिपोर्ट चिह्नित नहीं हो सकी।',
  'Could not prepare the photo.': 'फ़ोटो तैयार नहीं हो सकी।', 'Could not upload the photo.': 'फ़ोटो अपलोड नहीं हुई।',
  'Could not upload the delivery photo.': 'वितरण की फ़ोटो अपलोड नहीं हुई।',
  'Enter what was delivered and a quantity no greater than what is still needed.': 'क्या दिया गया और बाकी ज़रूरत से अधिक न होने वाली मात्रा लिखें।',
  'Write a response to the coordinator.': 'समन्वयक को जवाब लिखें।',
  'Explain why this animal report needs review.': 'बताएँ कि इस पशु रिपोर्ट की समीक्षा क्यों चाहिए।',
  'Tap the map to place an approximate pin first.': 'पहले नक्शे पर टैप करके अनुमानित पिन रखें।',
  'Choose a location within the Bhopal map area.': 'भोपाल के नक्शे के अंदर जगह चुनें।',
  'Wait for the photo to finish preparing.': 'फ़ोटो तैयार होने तक प्रतीक्षा करें।',
  'Add the need, quantity, locality, landmark, private address and approximate map pin before previewing.': 'पूर्वावलोकन से पहले ज़रूरत, मात्रा, इलाका, पहचान की जगह, निजी पता और अनुमानित पिन जोड़ें।',
  'Try again →': 'फिर कोशिश करें →', Volunteer: 'स्वयंसेवक', 'Your response to the coordinator': 'समन्वयक को आपका जवाब',
  'Unable to load fonts. Please reopen the app.': 'फ़ॉन्ट लोड नहीं हुए। कृपया ऐप फिर खोलें।',
  'Before you record': 'दर्ज करने से पहले', 'What Bhopal members will see': 'भोपाल के सदस्य क्या देखेंगे',
  'Added to My Commitments': 'मेरी प्रतिबद्धताओं में जोड़ा गया', 'Claimed by you': 'आपने ज़िम्मेदारी ली',
  'Explore map': 'नक्शा देखें',
  '“Give warmth. Share care.”': '“गर्माहट दें। देखभाल बाँटें।”',
  'Submitted': 'भेजा गया', 'Your request needs a reply': 'आपके अनुरोध को जवाब चाहिए',
  'You’re assigned until': 'आपको यह कार्य सौंपा गया है, अंतिम समय',
  'the claim expires': 'ज़िम्मेदारी की अवधि समाप्त होने तक',
  'Approximate pin:': 'अनुमानित पिन:',
  'Enter the six-digit code from your email.': 'ईमेल में आया छह अंकों का कोड लिखें।',
  'Return to sign up and enter your email.': 'खाता बनाने वाले पेज पर लौटें और ईमेल लिखें।',
  'A new code was sent to your email.': 'आपके ईमेल पर नया कोड भेजा गया है।',
  'Previous commitments': 'पिछली प्रतिबद्धताएँ', 'Partial delivery': 'आंशिक वितरण', Released: 'छोड़ा गया',
  'Awaiting confirmation': 'पुष्टि की प्रतीक्षा', 'View request →': 'अनुरोध देखें →',
  'The reporter marked permission to share this request.': 'रिपोर्ट करने वाले ने इस अनुरोध को साझा करने की अनुमति दर्ज की है।',
  'Permission to share was not confirmed. Check with the reporter before publishing.': 'साझा करने की अनुमति की पुष्टि नहीं हुई। प्रकाशित करने से पहले रिपोर्ट करने वाले से पूछें।',
  'Animal report. Check the location and reported need before publishing.': 'पशु रिपोर्ट। प्रकाशित करने से पहले जगह और बताई गई ज़रूरत जाँचें।',
  'Review will continue after the reporter replies.': 'रिपोर्ट करने वाले के जवाब के बाद समीक्षा जारी होगी।',
  'This report has already been reviewed.': 'इस रिपोर्ट की समीक्षा हो चुकी है।',
  'Publish this report?': 'क्या यह रिपोर्ट प्रकाशित करें?', 'Close this report': 'यह रिपोर्ट बंद करें',
  'The request will appear to Bhopal helpers after you confirm.': 'पुष्टि के बाद यह अनुरोध भोपाल के सहायकों को दिखेगा।',
  'Explain what needs to be confirmed before this report can be published.': 'बताएँ कि प्रकाशित करने से पहले किस बात की पुष्टि चाहिए।',
  'Choose why this report should be closed.': 'रिपोर्ट बंद करने का कारण चुनें।',
  Withdraw: 'वापस लें', 'Mark duplicate': 'डुप्लिकेट चिह्नित करें',
  'Question for the reporter': 'रिपोर्ट करने वाले के लिए सवाल', Reason: 'कारण',
  'Confirm publish': 'प्रकाशन की पुष्टि करें', 'Send question': 'सवाल भेजें', 'Confirm decision': 'निर्णय की पुष्टि करें',
  'Saving…': 'सहेजा जा रहा है…', 'Private address:': 'निजी पता:',
  'Reporter replied · ready to review': 'रिपोर्ट करने वाले ने जवाब दिया · समीक्षा के लिए तैयार',
  'Could not load the review queue.': 'समीक्षा सूची लोड नहीं हुई।',
  'Could not load this report.': 'यह रिपोर्ट लोड नहीं हुई।', 'Could not save the review.': 'समीक्षा सहेजी नहीं गई।',
  'Coordinator access is required.': 'समन्वयक की अनुमति आवश्यक है।',
  'e.g. Warm blankets for families': 'जैसे परिवारों के लिए गर्म कंबल', 'e.g. Warm blankets': 'जैसे गर्म कंबल',
  'e.g. TT Nagar': 'जैसे टीटी नगर', 'e.g. Near the park': 'जैसे पार्क के पास',
  'e.g. 5': 'जैसे ५',
  'Add delivery photo': 'वितरण की फ़ोटो जोड़ें', 'Replace delivery photo': 'वितरण की फ़ोटो बदलें',
  'Add photo': 'फ़ोटो जोड़ें', 'Replace photo': 'फ़ोटो बदलें', 'Claiming…': 'ज़िम्मेदारी ली जा रही है…',
  'Could not open directions.': 'दिशा निर्देश नहीं खुल सके।', 'Could not record the outcome.': 'वितरण दर्ज नहीं हुआ।',
  'Could not submit the request.': 'अनुरोध नहीं भेजा जा सका।',
  'A community member in Bhopal needs': 'भोपाल के एक सदस्य को',
  'A Bhopal community member needs': 'भोपाल के एक सदस्य को',
  'Preparing…': 'तैयार हो रहा है…', 'Sending…': 'भेजा जा रहा है…', 'Submitting…': 'भेजा जा रहा है…',
  'Request marked duplicate': 'अनुरोध डुप्लिकेट चिह्नित किया गया', 'Request withdrawn': 'अनुरोध वापस लिया गया',
  'Review the delivery': 'वितरण की समीक्षा करें', 'Your delivery': 'आपका वितरण',
  'Switch to English': 'अंग्रेज़ी चुनें', 'Switch to Hindi': 'हिंदी चुनें',
  'Request posted': 'अनुरोध पोस्ट हुआ', 'Delivery recorded': 'वितरण दर्ज हुआ',
  'Request reopened': 'अनुरोध फिर खुला', 'Request completed': 'अनुरोध पूरा हुआ',
  'Request approved': 'अनुरोध मंज़ूर हुआ', 'Request claimed': 'अनुरोध की ज़िम्मेदारी ली गई',
  'Claimed after expiry': 'समय समाप्त होने के बाद ज़िम्मेदारी ली गई', 'Claim released': 'ज़िम्मेदारी छोड़ी गई',
  'Reporter answered clarification': 'रिपोर्ट करने वाले ने स्पष्टीकरण दिया',
  'Coordinator asked for clarification': 'समन्वयक ने स्पष्टीकरण माँगा',
  'Animal report flagged for review': 'पशु रिपोर्ट समीक्षा के लिए चिह्नित हुई',
  'Open · Help needed': 'खुला · मदद चाहिए', 'All': 'सभी',
  'Confirm completion': 'पूरा होने की पुष्टि करें', 'Reopen with remaining need': 'बाकी ज़रूरत के साथ फिर खोलें',
  'Submit outcome': 'वितरण भेजें',
  'Enter a reason before continuing.': 'आगे बढ़ने से पहले कारण लिखें।',
};

function translate(value: string, language: 'en' | 'hi'): string {
  if (language === 'en') return value;
  if (hindi[value]) return hindi[value];
  const trimmed = value.trim();
  if (hindi[trimmed]) return value.replace(trimmed, hindi[trimmed]);
  const icon = value.match(/^([♡♧▤▣⌖◷✓○↺↻✎➤＋⊞⚑↗♙◉]\s+)(.*)$/);
  if (icon) return icon[1] + translate(icon[2], language);
  const count = value.match(/^(\d+) (requests|active|still needed|needed)$/);
  if (count) return `${new Intl.NumberFormat('hi-IN-u-nu-deva').format(Number(count[1]))} ${({ requests: 'अनुरोध', active: 'सक्रिय', 'still needed': 'अभी चाहिए', needed: 'चाहिए' } as Record<string, string>)[count[2]]}`;
  const patterns: [RegExp, (...parts: string[]) => string][] = [
    [/^Sign-in failed: (.*)$/, message => `लॉग इन विफल: ${translate(message, language)}`],
    [/^(\d+) requests need your reply$/, count => `${count} अनुरोधों को आपके जवाब की ज़रूरत है`],
    [/^(\d+) still needed$/, count => `${count} अभी चाहिए`],
    [/^A community member in Bhopal needs (.*)\.$/, need => `भोपाल के एक सदस्य को ${need} चाहिए।`],
    [/^A Bhopal community member needs (.*)\.$/, need => `भोपाल के एक सदस्य को ${need} चाहिए।`],
    [/^Partial delivery · (\d+) still needed$/, count => `आंशिक वितरण · ${count} अभी चाहिए`],
  ];
  for (const [pattern, render] of patterns) {
    const match = value.match(pattern);
    if (match) return render(...match.slice(1));
  }
  return value;
}

export function localizeError(value: string, language: 'en' | 'hi') {
  if (language === 'en') return value;
  const translated = translate(value, language);
  return translated === value ? hindi['Something went wrong. Please try again.'] : translated;
}

function translateChildren(children: ReactNode, language: 'en' | 'hi'): ReactNode {
  if (typeof children === 'string') return translate(children, language);
  if (typeof children === 'number' && language === 'hi') return new Intl.NumberFormat('hi-IN-u-nu-deva').format(children);
  if (Array.isArray(children)) return children.map(child => translateChildren(child, language));
  return children;
}

export function Text({ translate: shouldTranslate = true, ...props }: React.ComponentProps<typeof NativeText> & { translate?: boolean }) {
  const { language } = useLanguage();
  return <NativeText {...props} style={[props.style, language === 'hi' && { fontFamily: undefined }]} accessibilityLabel={props.accessibilityLabel && shouldTranslate ? translate(props.accessibilityLabel, language) : props.accessibilityLabel}>{shouldTranslate ? translateChildren(props.children, language) : props.children}</NativeText>;
}

export function TextInput(props: React.ComponentProps<typeof NativeTextInput>) {
  const { language } = useLanguage();
  return <NativeTextInput {...props} style={[props.style, language === 'hi' && { fontFamily: undefined }]} placeholder={props.placeholder ? translate(props.placeholder, language) : undefined} accessibilityLabel={props.accessibilityLabel ? translate(props.accessibilityLabel, language) : undefined} />;
}

export function Pressable(props: React.ComponentProps<typeof NativePressable>) {
  const { language } = useLanguage();
  return <NativePressable {...props} accessibilityLabel={props.accessibilityLabel ? translate(props.accessibilityLabel, language) : undefined} />;
}
