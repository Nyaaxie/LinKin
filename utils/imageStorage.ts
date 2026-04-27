import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../db/supabase';

export const saveImagePermanently = async (tempUri: string): Promise<string> => {
    const base64 = await FileSystem.readAsStringAsync(tempUri, {
        encoding: FileSystem.EncodingType.Base64,
    });

    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }

    const filename = `menu_${Date.now()}.jpg`;

    const { error } = await supabase.storage
        .from('menu-images')
        .upload(filename, bytes.buffer, {
            contentType: 'image/jpeg',
            upsert: true,
        });

    if (error) throw new Error(error.message);

    const { data: urlData } = supabase.storage
        .from('menu-images')
        .getPublicUrl(filename);

    return urlData.publicUrl;
};

export const deleteImage = async (url: string): Promise<void> => {
    try {
        const filename = url.split('/').pop();
        if (!filename) return;
        await supabase.storage.from('menu-images').remove([filename]);
    } catch (_) { }
};

export const ensureImageDir = async (): Promise<void> => { };