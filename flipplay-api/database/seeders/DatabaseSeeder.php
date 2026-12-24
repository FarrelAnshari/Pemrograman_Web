<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $blackClover = Media::create([
            'code' => 'ANM-001',
            'title' => 'Black Clover: Sword of the Wizard King',
            'type' => 'anime',
            'genre' => 'Aksi, Fantasi, Shonen',
            'rating' => 8.15,
            'synopsis' => 'Asta yang terlahir tanpa sihir tetap bertekad membuktikan mimpinya menjadi Kaisar Sihir. Tonton klimaks pertempuran epik dan lanjut baca kisah Spade Kingdom.',
            'is_available' => true,
            'total_episodes' => 170,
            'studio' => 'Studio Pierrot',
            'resolution' => '1080p Full HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/M-JD8QqStBg/maxresdefault.jpg',
        ]);

        $frieren = Media::create([
            'code' => 'ANM-002',
            'title' => "Sousou no Frieren (Beyond Journey's End)",
            'type' => 'anime',
            'genre' => 'Petualangan, Drama, Fantasi',
            'rating' => 9.24,
            'synopsis' => 'Sepuluh tahun setelah mengalahkan Raja Iblis, sang penyihir elf Frieren memulai perjalanan baru melintasi era demi memahami arti waktu dan manusia.',
            'is_available' => true,
            'total_episodes' => 28,
            'studio' => 'Madhouse',
            'resolution' => '4K Ultra HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/ZEkwCGJ3o7M/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'ANM-003',
            'title' => 'Solo Leveling: Arise',
            'type' => 'anime',
            'genre' => 'Aksi, Dungeon, Dark Fantasy',
            'rating' => 8.35,
            'synopsis' => 'Dari Hunter peringkat E terlemah di dunia, Sung Jinwoo menerima quest rahasia yang membuka gerbang kebangkitan Shadow Monarch terkuat.',
            'is_available' => true,
            'total_episodes' => 12,
            'studio' => 'A-1 Pictures',
            'resolution' => '1080p Full HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/1kQwjK4rGYg/maxresdefault.jpg',
        ]);

        $onePiece = Media::create([
            'code' => 'MNG-001',
            'title' => 'One Piece: Egghead Island',
            'type' => 'manga',
            'genre' => 'Aksi, Petualangan, Shonen',
            'rating' => 8.72,
            'synopsis' => 'Luffy dan Bajak Laut Topi Jerami tiba di Pulau Masa Depan Egghead, menguak rahasia Abad Kekosongan bersama ilmuwan jenius Dr. Vegapunk.',
            'is_available' => true,
            'total_chapters' => 1110,
            'author' => 'Eiichiro Oda',
            'is_colored' => true,
            'is_completed' => false,
            'file_path' => 'https://img.youtube.com/vi/MewJ5bEM-5U/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'MNG-002',
            'title' => 'Chainsaw Man',
            'type' => 'manga',
            'genre' => 'Aksi, Supranatural, Horor',
            'rating' => 8.41,
            'synopsis' => 'Denji bangkit kembali dengan kekuatan Iblis Gergaji setelah menyatu dengan Pochita, membawanya ke dalam divisi khusus pemburu iblis Public Safety.',
            'is_available' => true,
            'total_chapters' => 160,
            'author' => 'Tatsuki Fujimoto',
            'is_colored' => false,
            'is_completed' => false,
            'file_path' => 'https://img.youtube.com/vi/jk7QSGwupPA/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'ANM-011',
            'title' => 'Demon Slayer: Kimetsu no Yaiba',
            'type' => 'anime',
            'genre' => 'Aksi, Supranatural, Sejarah',
            'rating' => 8.20,
            'synopsis' => 'Tanjiro bersama para Hashira menjalani pelatihan batas akhir demi mempersiapkan perang penentuan di Infinity Castle melawan Muzan Kibutsuji.',
            'is_available' => true,
            'total_episodes' => 55,
            'studio' => 'ufotable',
            'resolution' => '1080p Full HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/Tf31dGdlWxE/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'ANM-012',
            'title' => 'Attack on Titan: The Final Season',
            'type' => 'anime',
            'genre' => 'Aksi, Militer, Misteri',
            'rating' => 8.79,
            'synopsis' => 'Kebenaran di balik tembok terungkap. Perang akbar bangsa Eldia dan Marley memasuki babak akhir yang menentukan takdir seluruh dunia.',
            'is_available' => true,
            'total_episodes' => 28,
            'studio' => 'MAPPA',
            'resolution' => '4K Ultra HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/SlNpRThS9t8/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'ANM-013',
            'title' => 'Bleach: Thousand-Year Blood War',
            'type' => 'anime',
            'genre' => 'Aksi, Shonen, Supranatural',
            'rating' => 8.97,
            'synopsis' => 'Soul Society berada di ambang kehancuran akibat invasi mendadak kekaisaran Quincy Wandenreich. Ichigo Kurosaki bangkit membuka kekuatan aslinya.',
            'is_available' => true,
            'total_episodes' => 26,
            'studio' => 'Studio Pierrot',
            'resolution' => '1080p Full HD',
            'has_sub_indo' => true,
            'file_path' => 'https://img.youtube.com/vi/e8YBesRKq_U/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'MNG-011',
            'title' => 'Spy x Family',
            'type' => 'manga',
            'genre' => 'Aksi, Komedi, Keluarga',
            'rating' => 8.40,
            'synopsis' => 'Twilight, seorang agen rahasia papan atas, harus membentuk keluarga fiktif bersama pembunuh bayaran dan anak telepati demi menjaga perdamaian dunia.',
            'is_available' => true,
            'total_chapters' => 105,
            'author' => 'Tatsuya Endo',
            'is_colored' => false,
            'is_completed' => false,
            'file_path' => 'https://img.youtube.com/vi/ofXigq9aIpo/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'MNG-012',
            'title' => 'Fullmetal Alchemist: Brotherhood',
            'type' => 'manga',
            'genre' => 'Aksi, Petualangan, Alkimia',
            'rating' => 9.11,
            'synopsis' => 'Edward dan Alphonse Elric menempuh pencarian panjang mencari Batu Bertuah demi mengembalikan tubuh mereka setelah melanggar tabu alkimia.',
            'is_available' => true,
            'total_chapters' => 108,
            'author' => 'Hiromu Arakawa',
            'is_colored' => false,
            'is_completed' => true,
            'file_path' => 'https://img.youtube.com/vi/1ac3_YdSSy0/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'MNG-013',
            'title' => '[Oshi no Ko]',
            'type' => 'manga',
            'genre' => 'Drama, Misteri, Industri Musik',
            'rating' => 8.52,
            'synopsis' => 'Di balik gemerlap lampu sorot panggung idol Ai Hoshino, tersembunyi misteri kelam dan rencana balas dendam yang mengarungi industri hiburan Jepang.',
            'is_available' => true,
            'total_chapters' => 166,
            'author' => 'Aka Akasaka',
            'is_colored' => false,
            'is_completed' => true,
            'file_path' => 'https://img.youtube.com/vi/1yXa8MAmocQ/maxresdefault.jpg',
        ]);

        Media::create([
            'code' => 'MNG-014',
            'title' => 'My Hero Academia: Final War',
            'type' => 'manga',
            'genre' => 'Aksi, Superhero, Shonen',
            'rating' => 8.15,
            'synopsis' => 'Deku dan seluruh pahlawan UA Class 1-A bersiap dalam perang habis-habisan melawan aliansi All For One dan Shigaraki demi melindungi peradaban.',
            'is_available' => true,
            'total_chapters' => 430,
            'author' => 'Kohei Horikoshi',
            'is_colored' => false,
            'is_completed' => true,
            'file_path' => 'https://img.youtube.com/vi/E5pcEwi6ynk/maxresdefault.jpg',
        ]);

        $user = User::create([
            'name' => 'Farrel Maulana Anshari',
            'email' => 'farrelmaulana.anshari@gmail.com',
            'password' => Hash::make('password123'),
            'tier' => 'VIP Member FlipPlay',
        ]);

        $user->media()->attach([
            $frieren->id => ['progress' => 14],
            $onePiece->id => ['progress' => 1050],
            $blackClover->id => ['progress' => 1],
        ]);

        $this->call(CreatorSeeder::class);
    }
}
