import { NetlifyExtension } from '@netlify/sdk';
import { onPreviewSuccess } from '../build-event.cjs';

const extension = new NetlifyExtension();
extension.addBuildEventHandler('onSuccess', onPreviewSuccess);

export { extension };
