import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'은혜마당 | 함께 걷는 믿음의 길',description:'말씀, 기도, 감사, 간증을 나누는 기독교 커뮤니티'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}</body></html>}
